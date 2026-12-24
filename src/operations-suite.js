const json = (data, status = 200) => Response.json(data, { status });
const clean = (value, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";
const positiveId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const money = (value) => Number.isFinite(Number(value)) && Number(value) >= 0 ? Math.round(Number(value) * 100) / 100 : null;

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
    && !path.startsWith("/admin/automation") && !path.startsWith("/admin/audit")) return null;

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
    const rows = await sql`INSERT INTO whatsapp_inventory_items(item_name,sku,unit,quantity,reorder_level,unit_cost,unit_price)
      VALUES(${name},${sku || null},${unit},${qty},${reorder},${cost},${price}) RETURNING *`;
    await sql`INSERT INTO whatsapp_inventory_movements(item_id,movement_type,quantity_delta,note) VALUES(${rows[0].id},'opening',${qty},'Opening stock')`;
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
    const rows = await sql`UPDATE whatsapp_inventory_items SET quantity=quantity+${delta},updated_at=NOW()
      WHERE id=${id} AND quantity+${delta} >= 0 RETURNING *`;
    if (!rows.length) return json({ error: "Item not found or adjustment would make stock negative." }, 409);
    await sql`INSERT INTO whatsapp_inventory_movements(item_id,movement_type,quantity_delta,note)
      VALUES(${id},${delta > 0 ? "adjustment_in" : "adjustment_out"},${delta},${clean(b.note,300)})`;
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
      const value = String(b[key]).slice(0,100);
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
