const json = (data, status = 200) => Response.json(data, { status });
const clean = (value, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";
const positiveId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const money = (value) => Number.isFinite(Number(value)) && Number(value) >= 0 ? Math.round(Number(value) * 100) / 100 : null;


const bytesToHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return bytesToHex(new Uint8Array(digest));
}
function secureEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let diff = 0; for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}
async function passwordHash(password, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g), (x) => parseInt(x, 16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 210000, hash: "SHA-256" }, key, 256);
  return bytesToHex(new Uint8Array(bits));
}
function cookieValue(request, name) {
  const cookie = request.headers.get("cookie") || "";
  const part = cookie.split(";").map((x) => x.trim()).find((x) => x.startsWith(name + "="));
  return part ? part.slice(name.length + 1) : "";
}
function staffCookie(value, maxAge) {
  return "jts_admin_session=" + value + "; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=" + maxAge;
}
export async function handleStaffAuth(request, sql) {
  const url = new URL(request.url);
  if (url.pathname === "/admin/staff/login" && request.method === "POST") {
    let body; try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
    const email = clean(body?.email, 180).toLowerCase(), password = typeof body?.password === "string" ? body.password : "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !password || password.length > 200)
      return json({ error: "Enter a valid email and password." }, 400);
    const users = await sql`SELECT id,email,full_name,password_hash,password_salt,role,is_active,failed_attempts,locked_until
      FROM whatsapp_admin_users WHERE email=${email} LIMIT 1`;
    const user = users[0];
    if (!user || !user.is_active || (user.locked_until && new Date(user.locked_until).getTime() > Date.now()))
      return json({ error: "Invalid credentials or account temporarily locked." }, 401);
    const actual = await passwordHash(password, user.password_salt);
    if (!secureEqual(actual, user.password_hash)) {
      await sql`UPDATE whatsapp_admin_users SET failed_attempts=failed_attempts+1,
        locked_until=CASE WHEN failed_attempts+1 >= 5 THEN NOW()+INTERVAL '15 minutes' ELSE locked_until END
        WHERE id=${user.id}`;
      return json({ error: "Invalid credentials or account temporarily locked." }, 401);
    }
    const token = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
    const tokenHash = await sha256Hex(token);
    await sql`DELETE FROM whatsapp_admin_sessions WHERE expires_at < NOW()`;
    await sql`UPDATE whatsapp_admin_users SET failed_attempts=0,locked_until=NULL,last_login_at=NOW() WHERE id=${user.id}`;
    await sql`INSERT INTO whatsapp_admin_sessions(token_hash,user_id,expires_at)
      VALUES(${tokenHash},${user.id},NOW()+INTERVAL '12 hours')`;
    return Response.json({ success:true,user:{id:user.id,email:user.email,full_name:user.full_name,role:user.role} }, {
      headers: { "set-cookie": staffCookie(token, 43200), "cache-control":"no-store" }
    });
  }
  if (url.pathname === "/admin/staff/logout" && request.method === "POST") {
    const token = cookieValue(request, "jts_admin_session");
    if (token) await sql`DELETE FROM whatsapp_admin_sessions WHERE token_hash=${await sha256Hex(token)}`;
    return Response.json({ success:true }, { headers: { "set-cookie": staffCookie("", 0), "cache-control":"no-store" } });
  }
  return null;
}
export async function getStaffSession(request, sql) {
  const token = cookieValue(request, "jts_admin_session");
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const hash = await sha256Hex(token);
  const rows = await sql`SELECT u.id,u.email,u.full_name,u.role,s.expires_at
    FROM whatsapp_admin_sessions s JOIN whatsapp_admin_users u ON u.id=s.user_id
    WHERE s.token_hash=${hash} AND s.expires_at>NOW() AND u.is_active=TRUE LIMIT 1`;
  if (rows.length) await sql`UPDATE whatsapp_admin_sessions SET last_seen_at=NOW() WHERE token_hash=${hash}`;
  return rows[0] || null;
}
export function staffCanAccess(path, method, role) {
  if (path.startsWith("/admin/staff/")) return false;
  if (method === "GET") return true;
  if (role === "admin") return true;
  if (role === "viewer") return false;
  if (role === "sales") {
    const exact = ["/admin/reply","/admin/conversations/assign","/admin/pipeline","/admin/projects"];
    const prefixes = ["/admin/enquiries/","/admin/handoffs/","/admin/quotes/"];
    return exact.includes(path) || ["/admin/enquiries","/admin/handoffs","/admin/quotes"].includes(path)
      || prefixes.some((prefix) => path.startsWith(prefix))
      || ["/admin/projects/update","/admin/projects/milestones","/admin/projects/milestones/update"].includes(path);
  }
  if (role === "finance") return ["/admin/invoices","/admin/quotes","/admin/projects/payments","/admin/payments"].some((p) => path === p || path.startsWith(p + "/"));
  if (role === "inventory") return path.startsWith("/admin/inventory/") || /^\/admin\/notifications\/\d+\/read$/.test(path);
  return false;
}

async function audit(sql, action, entity, entityId, details = {}) {
  await sql`INSERT INTO whatsapp_operations_audit(action,entity,entity_id,details)
    VALUES(${action},${entity},${entityId == null ? null : String(entityId)},${JSON.stringify(details)}::jsonb)`;
}

async function readBody(request) {
  try { return await request.json(); } catch { return null; }
}

export async function handleOperationsRequest(request, sql) {
  const url = new URL(request.url), path = url.pathname, method = request.method;
  if (!path.startsWith("/admin/operations") && !path.startsWith("/admin/customers")
    && !path.startsWith("/admin/invoices") && !path.startsWith("/admin/inventory")
    && !path.startsWith("/admin/notifications") && !path.startsWith("/admin/pipeline")
    && !path.startsWith("/admin/automation") && !path.startsWith("/admin/audit") && !path.startsWith("/admin/staff")) return null;

  if (method === "GET" && path === "/admin/staff/users") {
    const rows = await sql`SELECT id,email,full_name,role,is_active,last_login_at,created_at FROM whatsapp_admin_users ORDER BY created_at DESC`;
    return json({ users: rows });
  }
  if (method === "POST" && path === "/admin/staff/users") {
    const b = await readBody(request), email = clean(b?.email,180).toLowerCase(), name = clean(b?.full_name,120);
    const password = typeof b?.password === "string" ? b.password : "", role = clean(b?.role,20);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name || password.length < 12 || password.length > 200
      || !["admin","sales","finance","inventory","viewer"].includes(role))
      return json({ error:"Provide a valid email, name, role and a password of at least 12 characters." },400);
    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16))), hash = await passwordHash(password,salt);
    try {
      const rows = await sql`INSERT INTO whatsapp_admin_users(email,full_name,password_hash,password_salt,role)
        VALUES(${email},${name},${hash},${salt},${role}) RETURNING id,email,full_name,role,is_active,created_at`;
      await audit(sql,"staff.created","admin_user",rows[0].id,{email,role});
      return json({ user:rows[0] },201);
    } catch (error) { if (String(error).includes("unique")) return json({error:"That staff email already exists."},409); throw error; }
  }
  const staffDisable = path.match(/^\/admin\/staff\/users\/(\d+)\/disable$/);
  if (method === "POST" && staffDisable) {
    const id = positiveId(staffDisable[1]);
    const rows = await sql`UPDATE whatsapp_admin_users SET is_active=FALSE,updated_at=NOW() WHERE id=${id} RETURNING id,email,is_active`;
    if (!rows.length) return json({error:"Staff account not found."},404);
    await sql`DELETE FROM whatsapp_admin_sessions WHERE user_id=${id}`;
    await audit(sql,"staff.disabled","admin_user",id);
    return json({user:rows[0]});
  }

  if (method === "GET" && path === "/admin/operations/summary") {
    const [customers, invoices, inventory, notifications, pipeline] = await Promise.all([
      sql`SELECT COUNT(*)::int AS total FROM whatsapp_customers`,
      sql`SELECT COUNT(*) FILTER (WHERE status IN ('draft','issued','part_paid'))::int AS open,
        COALESCE(SUM(total_amount - paid_amount) FILTER (WHERE status IN ('issued','part_paid')),0)::numeric AS outstanding
        FROM whatsapp_invoices`,
      sql`SELECT COUNT(*) FILTER (WHERE quantity <= reorder_level)::int AS low_stock,
        COUNT(*)::int AS items FROM whatsapp_inventory_items WHERE is_active=TRUE`,
      sql`SELECT COUNT(*)::int AS unread FROM whatsapp_admin_notifications WHERE is_read=FALSE`,
      sql`SELECT stage,COUNT(*)::int AS count FROM whatsapp_sales_enquiries GROUP BY stage ORDER BY stage`,
    ]);
    return json({ customers: customers[0], invoices: invoices[0], inventory: inventory[0], notifications: notifications[0], pipeline: pipeline });
  }

  if (method === "GET" && path === "/admin/pipeline") {
    const rows = await sql`SELECT id,customer_name,whatsapp_number,service_interest,stage,lost_reason,assigned_to,updated_at
      FROM whatsapp_sales_enquiries ORDER BY updated_at DESC NULLS LAST,created_at DESC LIMIT 200`;
    return json({ enquiries: rows });
  }

  if (method === "GET" && path === "/admin/customers") {
    const q = "%" + clean(url.searchParams.get("q"), 100) + "%";
    const rows = await sql`SELECT c.*, (SELECT COUNT(*)::int FROM whatsapp_sales_enquiries e WHERE e.whatsapp_number=c.whatsapp_number) AS enquiries,
      (SELECT COUNT(*)::int FROM whatsapp_quotes q WHERE q.whatsapp_number=c.whatsapp_number) AS quotations
      FROM whatsapp_customers c WHERE c.customer_name ILIKE ${q} OR c.whatsapp_number ILIKE ${q}
      ORDER BY c.updated_at DESC LIMIT 200`;
    return json({ customers: rows });
  }
  if (method === "POST" && path === "/admin/customers") {
    const b = await readBody(request); if (!b) return json({ error: "Invalid JSON." }, 400);
    const phone = clean(b.whatsapp_number, 25).replace(/\D/g, ""), name = clean(b.customer_name, 120), email = clean(b.email, 180), notes = clean(b.notes, 3000);
    if (!/^[0-9]{8,20}$/.test(phone) || !name) return json({ error: "A valid WhatsApp number and customer name are required." }, 400);
    const rows = await sql`INSERT INTO whatsapp_customers(whatsapp_number,customer_name,email,organisation,notes)
      VALUES(${phone},${name},${email || null},${clean(b.organisation,160)},${notes})
      ON CONFLICT(whatsapp_number) DO UPDATE SET customer_name=EXCLUDED.customer_name,email=EXCLUDED.email,
      organisation=EXCLUDED.organisation,notes=EXCLUDED.notes,updated_at=NOW() RETURNING *`;
    await audit(sql, "customer.upsert", "customer", phone);
    return json({ customer: rows[0] }, 201);
  }

  if (method === "GET" && path === "/admin/invoices") {
    const rows = await sql`SELECT * FROM whatsapp_invoices ORDER BY created_at DESC LIMIT 250`;
    return json({ invoices: rows });
  }
  if (method === "POST" && path === "/admin/invoices") {
    const b = await readBody(request); if (!b) return json({ error: "Invalid JSON." }, 400);
    const phone = clean(b.whatsapp_number,25).replace(/\D/g, ""), title = clean(b.title,180), currency = clean(b.currency,5) || "UGX";
    if (!/^[0-9]{8,20}$/.test(phone) || !title || !Array.isArray(b.items) || !b.items.length || b.items.length > 40)
      return json({ error: "Provide a customer number, invoice title and 1–40 line items." }, 400);
    const items = []; let total = 0;
    for (const item of b.items) {
      const description = clean(item.description,180), quantity = Number(item.quantity), unit = money(item.unit_price);
      if (!description || !Number.isFinite(quantity) || quantity <= 0 || quantity > 100000 || unit === null)
        return json({ error: "Each line needs a description, positive quantity and valid unit price." }, 400);
      const amount = Math.round(quantity * unit * 100) / 100; total += amount;
      items.push({ description, quantity, unit_price: unit, amount });
    }
    total = Math.round(total * 100) / 100;
    const due = typeof b.due_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.due_date) ? b.due_date : null;
    const rows = await sql`INSERT INTO whatsapp_invoices(whatsapp_number,title,currency,items,total_amount,due_date,notes)
      VALUES(${phone},${title},${currency},${JSON.stringify(items)}::jsonb,${total},${due},${clean(b.notes,2000)}) RETURNING *`;
    await audit(sql, "invoice.created", "invoice", rows[0].id, { total, currency });
    return json({ invoice: rows[0] }, 201);
  }
  const invoicePay = path.match(/^\/admin\/invoices\/(\d+)\/payments$/);
  if (method === "POST" && invoicePay) {
    const id = positiveId(invoicePay[1]), b = await readBody(request), amount = money(b?.amount);
    if (!id || amount === null || amount <= 0) return json({ error: "A valid invoice and positive payment amount are required." }, 400);
    const rows = await sql`
      WITH updated AS (
        UPDATE whatsapp_invoices
        SET paid_amount=paid_amount+${amount},
          status=CASE WHEN paid_amount+${amount} >= total_amount THEN 'paid' ELSE 'part_paid' END,
          updated_at=NOW()
        WHERE id=${id} AND status IN ('issued','part_paid') AND paid_amount+${amount} <= total_amount
        RETURNING id,paid_amount,total_amount,status
      ), recorded AS (
        INSERT INTO whatsapp_invoice_payments(invoice_id,amount,method,reference,status)
        SELECT id,${amount},${clean(b.method,40)},${clean(b.reference,120)},'confirmed' FROM updated
        RETURNING id,invoice_id,amount,method,reference,status,created_at
      )
      SELECT updated.*,recorded.id AS payment_id,recorded.amount AS payment_amount
      FROM updated JOIN recorded ON recorded.invoice_id=updated.id
    `;
    if (!rows.length) return json({ error: "Invoice not found, already settled, void, or payment exceeds the outstanding balance." }, 409);
    await audit(sql, "invoice.payment_recorded", "invoice", id, { amount, payment_id:rows[0].payment_id });
    return json({ payment_id:rows[0].payment_id, paid_amount:rows[0].paid_amount,
      outstanding:Math.max(0,Number(rows[0].total_amount)-Number(rows[0].paid_amount)), status:rows[0].status });
  }

  if (method === "GET" && path === "/admin/inventory/items") {
    const rows = await sql`SELECT * FROM whatsapp_inventory_items WHERE is_active=TRUE ORDER BY item_name LIMIT 500`;
    return json({ items: rows });
  }
  if (method === "POST" && path === "/admin/inventory/items") {
    const b = await readBody(request); if (!b) return json({ error: "Invalid JSON." }, 400);
    const name = clean(b.item_name,160), sku = clean(b.sku,80), unit = clean(b.unit,30) || "units";
    const qty = Number(b.quantity ?? 0), reorder = Number(b.reorder_level ?? 0), cost = money(b.unit_cost ?? 0), price = money(b.unit_price ?? 0);
    if (!name || !Number.isFinite(qty) || qty < 0 || !Number.isFinite(reorder) || reorder < 0 || cost === null || price === null)
      return json({ error: "Provide a name and valid non-negative stock, reorder, cost and price values." }, 400);
    const rows = await sql`
      WITH created AS (
        INSERT INTO whatsapp_inventory_items(item_name,sku,unit,quantity,reorder_level,unit_cost,unit_price)
        VALUES(${name},${sku || null},${unit},${qty},${reorder},${cost},${price}) RETURNING *
      ), movement AS (
        INSERT INTO whatsapp_inventory_movements(item_id,movement_type,quantity_delta,note)
        SELECT id,'opening',quantity,'Opening stock' FROM created RETURNING item_id
      )
      SELECT created.* FROM created JOIN movement ON movement.item_id=created.id
    `;
    if (Number(rows[0].quantity) <= Number(rows[0].reorder_level)) {
      await sql`INSERT INTO whatsapp_admin_notifications(notification_type,title,message,entity_type,entity_id)
        VALUES('low_stock','Low stock: ' || ${name},'Opening quantity is at or below the reorder level.','inventory_item',${String(rows[0].id)})`;
    }
    await audit(sql, "inventory.item_created", "inventory_item", rows[0].id);
    return json({ item: rows[0] }, 201);
  }
  const stockPath = path.match(/^\/admin\/inventory\/items\/(\d+)\/adjust$/);
  if (method === "POST" && stockPath) {
    const id = positiveId(stockPath[1]), b = await readBody(request), delta = Number(b?.quantity_delta);
    if (!id || !Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 1000000) return json({ error: "A valid item and non-zero adjustment are required." }, 400);
    const rows = await sql`
      WITH updated AS (
        UPDATE whatsapp_inventory_items SET quantity=quantity+${delta},updated_at=NOW()
        WHERE id=${id} AND quantity+${delta} >= 0 RETURNING *
      ), movement AS (
        INSERT INTO whatsapp_inventory_movements(item_id,movement_type,quantity_delta,note)
        SELECT id,${delta > 0 ? "adjustment_in" : "adjustment_out"},${delta},${clean(b.note,300)} FROM updated
        RETURNING item_id
      )
      SELECT updated.* FROM updated JOIN movement ON movement.item_id=updated.id
    `;
    if (!rows.length) return json({ error: "Item not found or adjustment would make stock negative." }, 409);
    if (Number(rows[0].quantity) <= Number(rows[0].reorder_level)) {
      await sql`INSERT INTO whatsapp_admin_notifications(notification_type,title,message,entity_type,entity_id)
        SELECT 'low_stock','Low stock: ' || ${rows[0].item_name},'Stock is at or below the reorder level.','inventory_item',${String(id)}
        WHERE NOT EXISTS (SELECT 1 FROM whatsapp_admin_notifications WHERE entity_type='inventory_item' AND entity_id=${String(id)} AND is_read=FALSE)`;
    }
    await audit(sql, "inventory.adjusted", "inventory_item", id, { delta });
    return json({ item: rows[0] });
  }
  if (method === "GET" && path === "/admin/inventory/movements") {
    const rows = await sql`SELECT m.*,i.item_name,i.sku FROM whatsapp_inventory_movements m JOIN whatsapp_inventory_items i ON i.id=m.item_id ORDER BY m.created_at DESC LIMIT 300`;
    return json({ movements: rows });
  }

  if (method === "GET" && path === "/admin/notifications") {
    const rows = await sql`SELECT * FROM whatsapp_admin_notifications ORDER BY is_read,created_at DESC LIMIT 100`;
    return json({ notifications: rows });
  }
  const notificationRead = path.match(/^\/admin\/notifications\/(\d+)\/read$/);
  if (method === "POST" && notificationRead) {
    const id = positiveId(notificationRead[1]);
    const rows = await sql`UPDATE whatsapp_admin_notifications SET is_read=TRUE,read_at=NOW() WHERE id=${id} RETURNING *`;
    return rows.length ? json({ notification:rows[0] }) : json({ error:"Notification not found." },404);
  }

  if (method === "GET" && path === "/admin/automation/settings") {
    const rows = await sql`SELECT setting_key,setting_value,updated_at FROM whatsapp_automation_settings ORDER BY setting_key`;
    return json({ settings: rows, sending_enabled: false, note: "Reminder sending is disabled until approved Meta templates, opt-in checks and customer eligibility safeguards are configured." });
  }
  if (method === "POST" && path === "/admin/automation/settings") {
    const b = await readBody(request); if (!b || typeof b !== "object") return json({ error:"Invalid JSON." },400);
    const allowed = ["schedule_enabled","template_name","template_language","quiet_hours_start","quiet_hours_end","timezone"];
    for (const key of allowed) if (Object.hasOwn(b,key)) {
      if (key === "schedule_enabled" && typeof b[key] !== "boolean" && !["true","false"].includes(String(b[key]).toLowerCase()))
        return json({ error:"schedule_enabled must be true or false." },400);
      const value = key === "schedule_enabled" ? (b[key] === true || String(b[key]).toLowerCase() === "true" ? "true" : "false") : String(b[key]).slice(0,100);
      await sql`INSERT INTO whatsapp_automation_settings(setting_key,setting_value) VALUES(${key},${value})
        ON CONFLICT(setting_key) DO UPDATE SET setting_value=EXCLUDED.setting_value,updated_at=NOW()`;
    }
    await audit(sql,"automation.settings_updated","automation","settings");
    return json({ success:true, sending_enabled:false });
  }

  if (method === "GET" && path === "/admin/audit") {
    const rows = await sql`SELECT id,action,entity,entity_id,details,created_at FROM whatsapp_operations_audit ORDER BY created_at DESC LIMIT 200`;
    return json({ events:rows });
  }

  if (method === "POST" && path === "/admin/pipeline") {
    const b = await readBody(request), id = positiveId(b?.enquiry_id), stage = clean(b?.stage,30);
    const allowed = ["new","qualified","proposal","negotiation","won","lost"];
    if (!id || !allowed.includes(stage)) return json({ error:"A valid enquiry and pipeline stage are required." },400);
    const reason = stage === "lost" ? clean(b?.lost_reason,500) : "";
    if (stage === "lost" && !reason) return json({ error:"A lost reason is required." },400);
    const rows = await sql`UPDATE whatsapp_sales_enquiries SET stage=${stage},lost_reason=${reason || null},
      assigned_to=${clean(b?.assigned_to,100) || "Unassigned"},status=CASE WHEN ${stage} IN ('won','lost') THEN ${stage} ELSE status END,
      status_changed_at=NOW(),updated_at=NOW() WHERE id=${id} RETURNING *`;
    if (!rows.length) return json({ error:"Enquiry not found." },404);
    await audit(sql,"pipeline.stage_changed","enquiry",id,{stage,assigned_to:rows[0].assigned_to});
    return json({ enquiry:rows[0] });
  }
  return json({ error:"Method not allowed or unknown operations endpoint." },405);
}
