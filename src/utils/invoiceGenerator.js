/**
 * Invoice Generator Utility for Kisan Daily Fresh
 * Provides HTML generation, printable preview, and file download
 * for single or multiple order invoices.
 */

const formatCurrency = (val) => {
  const n = parseFloat(val ?? 0);
  return `₹${n.toFixed(2)}`;
};

const formatDate = (iso) => {
  if (!iso) return new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
};

/**
 * Builds the HTML content for an individual order invoice
 */
export const buildSingleInvoiceHtml = (order) => {
  const orderId = order.order_id ?? order.id ?? "N/A";
  const orderNumber = order.order_number ?? `KDF-${orderId}`;
  const placedAt = order.placed_at ?? order.created_at;
  const status = (order.order_status ?? order.status ?? "CONFIRMED").toUpperCase();
  const paymentMethod = (order.payment_method ?? "COD").toUpperCase();
  const paymentStatus = (order.payment_status ?? "UNPAID").toUpperCase();
  const deliveryType = (order.delivery_type ?? "STANDARD").toUpperCase();

  const deliveryName =
    order.delivery_name ||
    order.delivery_address?.name ||
    order.address?.name ||
    order.customer_name ||
    "Valued Customer";

  const deliveryAddress =
    typeof order.delivery_address === "string"
      ? order.delivery_address
      : order.delivery_address?.address || order.address?.address || "";

  const deliveryCity =
    order.delivery_city ||
    order.delivery_address?.city ||
    order.address?.city ||
    "";

  const deliveryState =
    order.delivery_state ||
    order.delivery_address?.state ||
    order.address?.state ||
    "";

  const deliveryPincode =
    order.delivery_pincode ||
    order.delivery_address?.pincode ||
    order.address?.pincode ||
    "";

  const deliveryMobile =
    order.delivery_mobile ||
    order.delivery_address?.mobile ||
    order.address?.mobile ||
    order.customer_phone ||
    "";

  const items = order.items || order.order_items || [];
  const subtotal = parseFloat(order.subtotal ?? 0);
  const discount = parseFloat(order.discount_amount ?? 0);
  const tax = parseFloat(order.tax_amount ?? 0);
  const deliveryFee = parseFloat(order.delivery_fee ?? 0);
  const totalAmount = parseFloat(order.total_amount ?? order.total ?? 0);

  // If subtotal wasn't explicitly set, calculate from items
  const computedSubtotal = subtotal > 0
    ? subtotal
    : items.reduce((acc, item) => {
        const p = parseFloat(item.unit_price ?? item.price ?? 0);
        const q = parseInt(item.quantity ?? item.qty ?? 1, 10);
        return acc + (p * q);
      }, 0);

  const finalGrandTotal = totalAmount > 0 ? totalAmount : (computedSubtotal - discount + tax + deliveryFee);

  const itemsRows = items.map((item, idx) => {
    const name = item.product_name || item.name || "Product";
    const variant = (item.variant_name || item.variant || "").trim();
    const qty = parseInt(item.quantity ?? item.qty ?? 1, 10);
    const unitPrice = parseFloat(item.unit_price ?? item.price ?? 0);
    const lineTotal = parseFloat(item.line_total ?? (unitPrice * qty));

    return `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 13px;">
          ${idx + 1}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: left;">
          <div style="font-weight: 600; color: #111827; font-size: 13px;">${name}</div>
          ${variant ? `<div style="font-size: 11px; color: #6b7280; margin-top: 2px;">Variant: ${variant}</div>` : ""}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #374151; font-size: 13px; font-weight: 500;">
          ${qty}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #374151; font-size: 13px;">
          ${formatCurrency(unitPrice)}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #111827; font-weight: 700; font-size: 13px;">
          ${formatCurrency(lineTotal)}
        </td>
      </tr>
    `;
  }).join("");

  return `
    <div class="invoice-container" style="max-width: 800px; margin: 0 auto 24px auto; background: #ffffff; padding: 32px; border-radius: 12px; font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; color: #1f2937; box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1); border: 1px solid #e5e7eb; page-break-after: always; break-after: page;">
      
      <!-- Top Brand & Title Bar -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
        <tr>
          <td style="vertical-align: top;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 24px; font-weight: 900; color: #046a38; letter-spacing: -0.5px;">KISAN DAILY FRESH</span>
            </div>
            <div style="font-size: 12px; color: #4b5563; margin-top: 4px;">Farm Fresh Daily Essentials Delivered Straight to You</div>
            <div style="font-size: 11px; color: #6b7280; margin-top: 2px;">Email: support@kisandailyfresh.in | Web: www.kisandailyfresh.in</div>
          </td>
          <td style="vertical-align: top; text-align: right;">
            <div style="font-size: 20px; font-weight: 800; color: #111827; letter-spacing: 0.5px; text-transform: uppercase;">TAX INVOICE</div>
            <div style="display: inline-block; margin-top: 6px; padding: 4px 10px; background: #ecfdf5; color: #046a38; font-size: 12px; font-weight: 700; border-radius: 9999px; border: 1px solid #a7f3d0;">
              Order: ${orderNumber}
            </div>
          </td>
        </tr>
      </table>

      <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 16px 0 20px 0;" />

      <!-- Meta info: Billed To / Order Details -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; background: #f9fafb; border-radius: 8px; overflow: hidden; border: 1px solid #f3f4f6;">
        <tr>
          <td style="width: 50%; padding: 16px; vertical-align: top; border-right: 1px solid #e5e7eb;">
            <div style="font-size: 11px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">Customer & Delivery Info</div>
            <div style="font-size: 14px; font-weight: 700; color: #111827;">${deliveryName}</div>
            ${deliveryAddress ? `<div style="font-size: 12px; color: #4b5563; margin-top: 4px; line-height: 1.4;">${deliveryAddress}</div>` : ""}
            ${(deliveryCity || deliveryState || deliveryPincode) ? `
              <div style="font-size: 12px; color: #4b5563; margin-top: 2px;">
                ${[deliveryCity, deliveryState].filter(Boolean).join(", ")} ${deliveryPincode ? `- ${deliveryPincode}` : ""}
              </div>
            ` : ""}
            ${deliveryMobile ? `<div style="font-size: 12px; color: #374151; font-weight: 600; margin-top: 6px;">Mobile: ${deliveryMobile}</div>` : ""}
          </td>
          <td style="width: 50%; padding: 16px; vertical-align: top;">
            <div style="font-size: 11px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">Order Summary</div>
            <table style="width: 100%; font-size: 12px; color: #4b5563; border-collapse: collapse;">
              <tr>
                <td style="padding: 2px 0; color: #6b7280;">Date Placed:</td>
                <td style="padding: 2px 0; text-align: right; font-weight: 600; color: #111827;">${formatDate(placedAt)}</td>
              </tr>
              <tr>
                <td style="padding: 2px 0; color: #6b7280;">Order Status:</td>
                <td style="padding: 2px 0; text-align: right; font-weight: 700; color: #046a38;">${status}</td>
              </tr>
              <tr>
                <td style="padding: 2px 0; color: #6b7280;">Payment Method:</td>
                <td style="padding: 2px 0; text-align: right; font-weight: 600; color: #111827;">${paymentMethod}</td>
              </tr>
              <tr>
                <td style="padding: 2px 0; color: #6b7280;">Payment Status:</td>
                <td style="padding: 2px 0; text-align: right; font-weight: 700; color: ${paymentStatus === 'PAID' ? '#046a38' : '#d97706'};">${paymentStatus}</td>
              </tr>
              <tr>
                <td style="padding: 2px 0; color: #6b7280;">Delivery Type:</td>
                <td style="padding: 2px 0; text-align: right; font-weight: 600; color: #111827;">${deliveryType}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <!-- Items Table -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr style="background: #046a38; color: #ffffff;">
            <th style="padding: 10px 12px; font-size: 12px; font-weight: 700; text-align: center; width: 40px; border-top-left-radius: 6px;">#</th>
            <th style="padding: 10px 12px; font-size: 12px; font-weight: 700; text-align: left;">Item Description</th>
            <th style="padding: 10px 12px; font-size: 12px; font-weight: 700; text-align: center; width: 60px;">Qty</th>
            <th style="padding: 10px 12px; font-size: 12px; font-weight: 700; text-align: right; width: 110px;">Unit Price</th>
            <th style="padding: 10px 12px; font-size: 12px; font-weight: 700; text-align: right; width: 110px; border-top-right-radius: 6px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows || `<tr><td colspan="5" style="padding: 20px; text-align: center; color: #9ca3af; font-size: 13px;">No items listed</td></tr>`}
        </tbody>
      </table>

      <!-- Price Breakdown & Notes -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
        <tr>
          <td style="width: 55%; vertical-align: top; padding-right: 20px;">
            ${order.notes ? `
              <div style="background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 12px; font-size: 12px; color: #92400e; margin-bottom: 12px;">
                <span style="font-weight: 700;">Customer Note:</span> "${order.notes}"
              </div>
            ` : ""}
            <div style="font-size: 11px; color: #6b7280; line-height: 1.5;">
              <p style="margin: 0 0 4px 0;"><strong>Terms & Conditions:</strong></p>
              <ul style="margin: 0; padding-left: 16px;">
                <li>Goods once sold are covered under Kisan Daily Fresh return and freshness guarantee policies.</li>
                <li>All prices listed are inclusive of applicable GST / taxes.</li>
                <li>This is a computer generated invoice and does not require a physical signature.</li>
              </ul>
            </div>
          </td>
          <td style="width: 45%; vertical-align: top;">
            <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 8px; color: #4b5563;">Items Subtotal:</td>
                <td style="padding: 6px 8px; text-align: right; font-weight: 600; color: #111827;">${formatCurrency(computedSubtotal)}</td>
              </tr>
              ${discount > 0 ? `
                <tr>
                  <td style="padding: 6px 8px; color: #046a38;">Discount:</td>
                  <td style="padding: 6px 8px; text-align: right; font-weight: 600; color: #046a38;">- ${formatCurrency(discount)}</td>
                </tr>
              ` : ""}
              ${tax > 0 ? `
                <tr>
                  <td style="padding: 6px 8px; color: #4b5563;">GST / Taxes:</td>
                  <td style="padding: 6px 8px; text-align: right; font-weight: 600; color: #111827;">${formatCurrency(tax)}</td>
                </tr>
              ` : ""}
              <tr>
                <td style="padding: 6px 8px; color: #4b5563;">Delivery Fee:</td>
                <td style="padding: 6px 8px; text-align: right; font-weight: 600; color: #111827;">
                  ${deliveryFee === 0 ? '<span style="color: #046a38; font-weight: 700;">FREE</span>' : formatCurrency(deliveryFee)}
                </td>
              </tr>
              <tr style="border-top: 2px solid #e5e7eb;">
                <td style="padding: 10px 8px; font-size: 15px; font-weight: 800; color: #111827;">Total Amount:</td>
                <td style="padding: 10px 8px; text-align: right; font-size: 16px; font-weight: 900; color: #046a38;">
                  ${formatCurrency(finalGrandTotal)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <!-- Footer Message -->
      <div style="border-top: 1px dashed #d1d5db; padding-top: 16px; text-align: center; font-size: 12px; color: #6b7280;">
        <span style="font-weight: 600; color: #046a38;">Thank you for shopping with Kisan Daily Fresh!</span>
        <div style="margin-top: 2px; font-size: 11px;">For any queries or customer support, please contact support@kisandailyfresh.in</div>
      </div>

    </div>
  `;
};

/**
 * Creates the complete standalone HTML page ready for printing / downloading
 */
export const createInvoiceDocument = (contentHtml, title = "Tax Invoice - Kisan Daily Fresh") => {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      background-color: #f3f4f6;
      padding: 24px 16px;
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    @page {
      size: A4;
      margin: 10mm;
    }
    @media print {
      body {
        background-color: #ffffff;
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
      .invoice-container {
        box-shadow: none !important;
        border: none !important;
        padding: 0 !important;
        margin-bottom: 0 !important;
        max-width: 100% !important;
      }
    }
    .action-bar {
      max-width: 800px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 18px;
      font-size: 14px;
      font-weight: 600;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      transition: all 0.2s ease;
      text-decoration: none;
    }
    .btn-primary {
      background-color: #046a38;
      color: #ffffff;
    }
    .btn-primary:hover {
      background-color: #03522b;
    }
  </style>
</head>
<body>
  <div class="action-bar no-print">
    <button class="btn btn-primary" onclick="window.print()">
      🖨️ Print / Save as PDF
    </button>
  </div>
  ${contentHtml}
</body>
</html>`;
};

/**
 * Downloads a single order invoice or opens printable window
 */
export const downloadInvoice = (order) => {
  if (!order) return;
  const orderId = order.order_id ?? order.id ?? "order";
  const orderNumber = order.order_number ?? `KDF-${orderId}`;
  const title = `Invoice_${orderNumber}`;

  const invoiceHtml = buildSingleInvoiceHtml(order);
  const fullHtml = createInvoiceDocument(invoiceHtml, title);

  // 1. Direct file download as HTML file
  const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `${title}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // 2. Open printable preview window so user can also Save as PDF directly
  const printWindow = window.open("", "_blank");
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(fullHtml);
    printWindow.document.close();
    // Auto-prompt print after DOM renders
    setTimeout(() => {
      try {
        printWindow.focus();
        printWindow.print();
      } catch (e) {
        console.error("Auto print failed:", e);
      }
    }, 400);
  }

  // Clean up object url
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
};

/**
 * Downloads invoices for all orders in the list
 */
export const downloadAllInvoices = (orders = []) => {
  if (!orders || orders.length === 0) return;

  const combinedHtml = orders.map((ord) => buildSingleInvoiceHtml(ord)).join("");
  const title = `All_Invoices_KisanDailyFresh_${new Date().toISOString().slice(0, 10)}`;
  const fullHtml = createInvoiceDocument(combinedHtml, title);

  // 1. Direct file download as HTML file
  const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `${title}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // 2. Open printable preview window
  const printWindow = window.open("", "_blank");
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(fullHtml);
    printWindow.document.close();
    setTimeout(() => {
      try {
        printWindow.focus();
        printWindow.print();
      } catch (e) {
        console.error("Auto print failed:", e);
      }
    }, 400);
  }

  setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
};
