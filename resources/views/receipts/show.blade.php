<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Receipt {{ $order->order_number }}</title>
    <style>
        @page {
            size: 100mm auto;
            margin: 8mm;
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
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
            font-size: 9.5pt;
            line-height: 1.35;
        }
        body {
            padding: 16px 14px;
            display: flex;
            justify-content: center;
        }
        .container {
            width: 100%;
            max-width: 350px;
            margin: 0 auto;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }

        .brand-accent-line {
            height: 3px;
            background-color: #E05A26;
            margin-bottom: 12px;
            border-radius: 2px;
        }

        .logo-box {
            text-align: center;
            margin-bottom: 6px;
        }
        .logo-img {
            max-height: 48px;
            width: auto;
            max-width: 190px;
            display: inline-block;
            object-fit: contain;
        }
        .title {
            font-size: 15pt;
            font-weight: bold;
            color: #000000;
            text-transform: uppercase;
            margin: 4px 0 2px;
            letter-spacing: 0.5px;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
        }
        .subtitle {
            font-size: 9pt;
            color: #6e6e6e;
            margin: 0 0 8px;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
        }

        /* Live Collection Status Callout */
        .live-status {
            text-align: center;
            font-size: 9pt;
            font-weight: bold;
            color: #E05A26;
            margin: 6px 0 8px;
            text-transform: uppercase;
            letter-spacing: 0.4px;
        }

        .divider-solid {
            border-top: 0.8pt solid #000000;
            margin: 8px 0;
        }
        .divider-light {
            border-top: 0.4pt solid #CCCCCC;
            margin: 8px 0;
        }

        .meta-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9pt;
            color: #555555;
            margin: 4px 0;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
        }
        .meta-table td {
            padding: 2.5px 0;
            vertical-align: top;
        }
        .meta-label {
            width: 38%;
            color: #555555;
            text-align: left;
        }
        .meta-value {
            text-align: right;
            color: #555555;
        }
        .meta-value a {
            color: #E05A26;
            text-decoration: none;
            font-weight: bold;
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 6px;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
        }
        .items-table th {
            font-size: 8pt;
            font-weight: bold;
            color: #000000;
            padding: 4px 0;
            border-bottom: 0.5pt solid #CCCCCC;
        }
        .items-table td {
            font-size: 9pt;
            color: #000000;
            padding: 4px 0;
            vertical-align: top;
        }

        .totals-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 6px;
            font-size: 9pt;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
        }
        .totals-table td {
            padding: 2.5px 0;
        }
        .tot-label {
            color: #6e6e6e;
        }
        .tot-val {
            text-align: right;
            color: #000000;
        }
        .grand-total td {
            font-size: 13pt;
            font-weight: bold;
            color: #000000;
            padding-top: 6px;
            border-top: 0.8pt solid #000000;
        }
        .grand-total .tot-val {
            color: #E05A26;
        }

        .qr-section {
            text-align: center;
            margin-top: 14px;
        }
        .qr-img {
            width: 115px;
            height: 115px;
            margin: 0 auto;
            display: block;
        }
        .qr-caption {
            font-size: 8pt;
            color: #6e6e6e;
            margin: 6px 0 8px;
        }

        .footer-thanks {
            font-size: 10.5pt;
            font-weight: bold;
            color: #000000;
            margin: 8px 0 2px;
            text-align: center;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
        }
        .footer-compliance {
            font-size: 7.5pt;
            color: #6e6e6e;
            margin: 0;
            text-align: center;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
        }
        .footer-compliance strong {
            color: #E05A26;
        }

        .action-bar {
            margin-top: 16px;
            padding-top: 10px;
            border-top: 0.4pt solid #CCCCCC;
            display: flex;
            gap: 8px;
        }
        .action-btn {
            flex: 1;
            padding: 8px;
            border-radius: 6px;
            font-size: 9pt;
            font-weight: bold;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
            text-align: center;
            text-decoration: none;
            cursor: pointer;
        }
        .btn-print {
            background: #E05A26;
            color: #FFFFFF;
            border: 1px solid #E05A26;
        }
        .btn-store {
            background: #FFFFFF;
            color: #000000;
            border: 1px solid #000000;
        }

        @media print {
            body { padding: 0; }
            .action-bar { display: none !important; }
        }
    </style>
</head>
@php
    $merchantName = 'NYUMBA CEMENT';
    $merchantLogo = $logoBase64 ?? ($logoWebUrl ?? asset('images/nyumbalogo.jpg'));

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
    $mapsUrl = $order->pickupLocation?->resolved_maps_url
        ?? ($order->delivery['google_maps_url'] ?? null);

    // Live Collection Status Headline
    $statusText = match ($order->status) {
        'picked_up' => 'READY FOR COLLECTION AT DEPOT',
        'delivered' => 'ORDER COLLECTED',
        'paid' => 'PAYMENT CONFIRMED · SCHEDULE PENDING',
        default => 'ORDER PAYMENT CONFIRMED',
    };

    $displayPickupDate = !empty($order->delivery['pickup_date'])
        ? date('d M Y', strtotime($order->delivery['pickup_date']))
        : (!empty($order->confirmed_pickup_date)
            ? $order->confirmed_pickup_date->format('d M Y')
            : 'Scheduled Date');

    $qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' . urlencode($receiptUrl);
@endphp
<body>
    <div class="container">
        <!-- Subtle Evopay Orange Accent Line -->
        <div class="brand-accent-line"></div>

        <!-- Nyumba Cement Logo -->
        <div class="logo-box">
            @if(!empty($merchantLogo))
                <img src="{{ $merchantLogo }}" class="logo-img" alt="Nyumba Cement" />
            @endif
        </div>

        <!-- Business Header -->
        <div class="text-center">
            <div class="title">{{ $merchantName }}</div>
            <p class="subtitle">Official Payment Receipt &amp; Collection Pass</p>
            <div class="live-status">{{ $statusText }}</div>
        </div>

        <div class="divider-solid"></div>

        <!-- Metadata Rows -->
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
                <td class="meta-value">
                    {{ $pickupDepot }}
                    @if($mapsUrl)
                        <br><a href="{{ $mapsUrl }}" target="_blank" rel="noopener noreferrer">Directions on Google Maps →</a>
                    @endif
                </td>
            </tr>
            <tr>
                <td class="meta-label">Pickup Date</td>
                <td class="meta-value">{{ $displayPickupDate }}</td>
            </tr>
        </table>

        <!-- Items Table -->
        <table class="items-table">
            <thead>
                <tr>
                    <th class="text-left">ITEM</th>
                    <th class="text-right" style="width: 45px;">QTY</th>
                    <th class="text-right" style="width: 70px;">TOTAL</th>
                </tr>
            </thead>
            <tbody>
                @foreach(($order->items ?? []) as $it)
                    <tr>
                        <td class="text-left">
                            {{ $it['productName'] ?? 'Item' }}
                            @if(!empty($it['unitLabel']))
                                <br><span style="font-size: 7.5pt; color: #6e6e6e;">{{ $it['unitLabel'] }}</span>
                            @endif
                        </td>
                        <td class="text-right">{{ $it['qty'] ?? 1 }}</td>
                        <td class="text-right">{{ number_format((float)($it['lineTotal'] ?? 0), 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <div class="divider-solid" style="border-width: 0.5pt; margin-top: 6px;"></div>

        <!-- Totals -->
        <table class="totals-table">
            <tr>
                <td class="tot-label">Subtotal</td>
                <td class="tot-val">KES {{ number_format($subtotal, 2) }}</td>
            </tr>
            <tr>
                <td class="tot-label">VAT (16%)</td>
                <td class="tot-val">KES {{ number_format($tax, 2) }}</td>
            </tr>
            <tr class="grand-total">
                <td>TOTAL</td>
                <td class="tot-val">KES {{ number_format($subtotal, 2) }}</td>
            </tr>
        </table>

        <!-- QR Code Section -->
        <div class="qr-section">
            <img src="{{ $qrUrl }}" class="qr-img" alt="QR Code" />
            <p class="qr-caption">Scan to verify collection pass online</p>
        </div>

        <div class="divider-light" style="margin-top: 10px;"></div>

        <!-- Footer -->
        <p class="footer-thanks">Thank you for your business!</p>
        <p class="footer-compliance">Nyumba Cement | Powered by <strong>Evopay Checkout</strong></p>

        <!-- On-Screen Actions -->
        <div class="action-bar">
            <button type="button" onclick="window.print()" class="action-btn btn-print">
                Print / Save PDF
            </button>
            <a href="/shop" class="action-btn btn-store">
                Back to Shop
            </a>
        </div>
    </div>
</body>
</html>