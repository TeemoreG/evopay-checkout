<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Receipt {{ $order->order_number }}</title>
    <style>
        @page {
            size: 100mm auto;
            margin: 6mm;
        }
        * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact;
        }
        html, body {
            margin: 0;
            padding: 0;
            background: #FFFFFF;
            color: #000000;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            -webkit-font-smoothing: antialiased;
        }
        body {
            padding: 16px 14px;
            display: flex;
            justify-content: center;
        }
        .receipt-wrapper {
            width: 100%;
            max-width: 440px;
            margin: 0 auto;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .bold { font-weight: 800; }

        .logo-box {
            text-align: center;
            margin-bottom: 8px;
        }
        .logo-img {
            height: 38px;
            width: auto;
            max-width: 160px;
            display: inline-block;
        }
        .title {
            font-size: 21px;
            font-weight: 900;
            color: #000000;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin: 4px 0 2px;
        }
        .subtitle {
            font-size: 13px;
            font-weight: 600;
            color: #333333;
            margin: 0 0 10px;
        }

        .divider-solid {
            border-top: 1.5px solid #000000;
            margin: 10px 0;
        }
        .divider-light {
            border-top: 1px solid #E5E7EB;
            margin: 12px 0;
        }

        .meta-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
            margin: 6px 0;
        }
        .meta-table td {
            padding: 3.5px 0;
            vertical-align: top;
        }
        .meta-label {
            width: 36%;
            color: #4B5563;
            font-weight: 600;
        }
        .meta-value {
            text-align: right;
            color: #000000;
            font-weight: 700;
            word-break: break-word;
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
        }
        .items-table th {
            font-size: 11px;
            font-weight: 900;
            color: #000000;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 6px 0;
            border-bottom: 1.5px solid #000000;
        }
        .items-table td {
            font-size: 13px;
            color: #000000;
            padding: 7px 0;
            vertical-align: top;
            border-bottom: 1px solid #F3F4F6;
        }
        .item-name {
            font-weight: 800;
            color: #000000;
        }
        .item-unit {
            font-size: 11px;
            font-weight: 600;
            color: #4B5563;
            margin-top: 1px;
        }

        .totals-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
            font-size: 13px;
        }
        .totals-table td {
            padding: 3.5px 0;
        }
        .tot-label {
            color: #4B5563;
            font-weight: 600;
        }
        .tot-val {
            text-align: right;
            color: #000000;
            font-weight: 700;
        }
        .grand-total td {
            font-size: 18px;
            font-weight: 900;
            color: #000000;
            padding-top: 8px;
            border-top: 1.5px solid #000000;
        }

        .qr-section {
            text-align: center;
            margin-top: 16px;
            padding-top: 4px;
        }
        .qr-img {
            width: 130px;
            height: 130px;
            margin: 0 auto 6px;
            display: block;
        }
        .qr-caption {
            font-size: 11px;
            font-weight: 600;
            color: #4B5563;
            margin: 0 0 12px;
        }

        .footer-thanks {
            font-size: 15px;
            font-weight: 900;
            color: #000000;
            margin: 10px 0 3px;
            text-align: center;
        }
        .footer-brand {
            font-size: 11px;
            font-weight: 600;
            color: #6B7280;
            margin: 0;
            text-align: center;
        }

        .action-bar {
            margin-top: 18px;
            padding-top: 12px;
            border-top: 1px solid #E5E7EB;
            display: flex;
            gap: 10px;
        }
        .action-btn {
            flex: 1;
            padding: 11px;
            border-radius: 10px;
            font-size: 12px;
            font-weight: 800;
            text-align: center;
            text-decoration: none;
            cursor: pointer;
            border: none;
        }
        .btn-print {
            background: #000000;
            color: #FFFFFF;
        }
        .btn-store {
            background: #F3F4F6;
            color: #000000;
        }

        @media print {
            body { padding: 0; }
            .action-bar { display: none !important; }
        }
    </style>
</head>
@php
    $merchantName = $merchant->name ?? 'NYUMBA CEMENT';

    $subtotal = (float) $order->total_amount;
    $tax = round($subtotal - ($subtotal / 1.16), 2);

    $customerDisplay = $order->customer['name'] ?? ($order->customer['phone'] ?? 'Customer');

    $methodRaw = strtolower((string) ($order->payment_method ?? ''));
    $paymentDisplay = str_contains($methodRaw, 'mpesa')
        ? 'M-Pesa'
        : (str_contains($methodRaw, 'airtel')
            ? 'Airtel Money'
            : (str_contains($methodRaw, 'card') || str_contains($methodRaw, 'mpgs') ? 'Card' : 'Cash'));
    if ($order->mpesa_receipt) {
        $paymentDisplay .= ' (' . $order->mpesa_receipt . ')';
    }

    $dateDisplay = $order->created_at
        ? $order->created_at->timezone('Africa/Nairobi')->format('d M Y H:i')
        : date('d M Y H:i');

    $pickupDepot = $order->delivery['pickup_location_name'] ?? 'Mombasa Cement Limited - Athi River Plant';

    $qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' . urlencode($receiptUrl);
@endphp
<body>
    <div class="receipt-wrapper">
        <!-- Logo -->
        <div class="logo-box">
            @if(!empty($logoBase64))
                <img src="{{ $logoBase64 }}" class="logo-img" alt="Evopay">
            @else
                <img src="/images/logo.png" class="logo-img" alt="Evopay" onerror="this.style.display='none'">
            @endif
        </div>

        <!-- Header -->
        <div class="text-center">
            <div class="title">{{ $merchantName }}</div>
            <p class="subtitle">Official Payment Receipt &amp; Collection Pass</p>
        </div>

        <div class="divider-solid"></div>

        <!-- Metadata -->
        <table class="meta-table">
            <tr>
                <td class="meta-label">Invoice</td>
                <td class="meta-value">{{ $order->order_number }}</td>
            </tr>
            <tr>
                <td class="meta-label">Customer</td>
                <td class="meta-value">{{ $customerDisplay }}</td>
            </tr>
            <tr>
                <td class="meta-label">Date</td>
                <td class="meta-value">{{ $dateDisplay }}</td>
            </tr>
            <tr>
                <td class="meta-label">Payment</td>
                <td class="meta-value">{{ $paymentDisplay }}</td>
            </tr>
            <tr>
                <td class="meta-label">Pickup Depot</td>
                <td class="meta-value">{{ $pickupDepot }}</td>
            </tr>
            @if(!empty($order->delivery['pickup_date']))
                <tr>
                    <td class="meta-label">Pickup Date</td>
                    <td class="meta-value">{{ date('d M Y', strtotime($order->delivery['pickup_date'])) }}</td>
                </tr>
            @endif
        </table>

        <!-- Items Table -->
        <table class="items-table">
            <thead>
                <tr>
                    <th class="text-left">ITEM</th>
                    <th class="text-right" style="width: 50px;">QTY</th>
                    <th class="text-right" style="width: 80px;">TOTAL</th>
                </tr>
            </thead>
            <tbody>
                @foreach(($order->items ?? []) as $it)
                    <tr>
                        <td class="text-left">
                            <div class="item-name">{{ $it['productName'] ?? 'Item' }}</div>
                            @if(!empty($it['unitLabel']))
                                <div class="item-unit">{{ $it['unitLabel'] }}</div>
                            @endif
                        </td>
                        <td class="text-right bold">{{ $it['qty'] ?? 1 }}</td>
                        <td class="text-right bold">{{ number_format((float)($it['lineTotal'] ?? 0), 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <!-- Totals -->
        <table class="totals-table">
            <tr>
                <td class="tot-label">Subtotal</td>
                <td class="tot-val">KES {{ number_format($subtotal, 2) }}</td>
            </tr>
            <tr>
                <td class="tot-label">Store Pickup</td>
                <td class="tot-val">FREE</td>
            </tr>
            <tr class="grand-total">
                <td class="bold">TOTAL</td>
                <td class="tot-val bold">KES {{ number_format($subtotal, 2) }}</td>
            </tr>
        </table>

        <!-- QR Code (Links directly to the real receipt URL) -->
        <div class="qr-section">
            <img src="{{ $qrUrl }}" class="qr-img" alt="QR Code">
            <p class="qr-caption">Scan to view receipt online</p>
        </div>

        <div class="divider-light"></div>

        <!-- Footer -->
        <p class="footer-thanks">Thank you for your business!</p>
        <p class="footer-brand">Evopay Checkout · {{ $merchantName }}</p>

        <!-- On-Screen Actions -->
        <div class="action-bar">
            <button type="button" onclick="window.print()" class="action-btn btn-print">
                Print / Save Receipt
            </button>
            <a href="/shop" class="action-btn btn-store">
                Back to Shop
            </a>
        </div>
    </div>
</body>
</html>