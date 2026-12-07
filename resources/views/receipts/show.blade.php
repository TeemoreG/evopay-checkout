<!DOCTYPE html>
<html lang="en">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Receipt {{ $order->order_number }}</title>
    <style>
        @page {
            size: 100mm 230mm;
            margin: 8mm;
        }
        * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact;
        }
        body {
            margin: 0;
            padding: 0;
            font-family: 'Times New Roman', Times, 'DejaVu Serif', serif;
            color: #000000;
            background: #FFFFFF;
            font-size: 9pt;
            line-height: 1.35;
        }
        .container {
            width: 100%;
            max-width: 100mm;
            margin: 0 auto;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .bold { font-weight: bold; }
        
        .logo-box {
            text-align: center;
            margin-bottom: 2mm;
        }
        .logo-img {
            height: 32px;
            width: auto;
            max-width: 48mm;
        }
        .title {
            font-size: 15pt;
            font-weight: bold;
            color: #000000;
            text-transform: uppercase;
            margin: 2mm 0 1mm;
            letter-spacing: 0.5px;
        }
        .subtitle {
            font-size: 9pt;
            color: #6e6e6e;
            margin: 0;
        }
        .kra-pin {
            font-size: 8pt;
            color: #6e6e6e;
            margin: 1mm 0 0;
        }

        .divider-solid {
            border-top: 0.7pt solid #000000;
            margin: 3mm 0;
        }
        .divider-light {
            border-top: 0.4pt solid #CCCCCC;
            margin: 2.5mm 0;
        }

        .meta-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9pt;
            color: #555555;
            margin-bottom: 2mm;
        }
        .meta-table td {
            padding: 1mm 0;
            vertical-align: top;
        }
        .meta-label {
            width: 38%;
            color: #555555;
        }
        .meta-value {
            text-align: right;
            color: #555555;
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 1mm;
        }
        .items-table th {
            font-size: 8pt;
            font-weight: bold;
            color: #000000;
            padding: 1.5mm 0;
            border-bottom: 0.5pt solid #CCCCCC;
        }
        .items-table td {
            font-size: 9pt;
            color: #000000;
            padding: 1.5mm 0;
            vertical-align: top;
        }

        .totals-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 2mm;
            font-size: 9pt;
        }
        .totals-table td {
            padding: 1mm 0;
        }
        .tot-label {
            color: #6e6e6e;
        }
        .tot-val {
            text-align: right;
            color: #000000;
        }
        .grand-total {
            font-size: 13pt;
            font-weight: bold;
            color: #000000;
            padding-top: 2mm;
            border-top: 0.6pt solid #000000;
        }

        .qr-section {
            text-align: center;
            margin-top: 4mm;
        }
        .qr-img {
            width: 28mm;
            height: 28mm;
            margin: 0 auto;
            display: block;
        }
        .qr-caption {
            font-size: 8pt;
            color: #6e6e6e;
            margin: 1.5mm 0 2mm;
        }
        .status-badge {
            font-size: 10pt;
            font-weight: bold;
            color: #E35904;
            text-transform: uppercase;
            margin: 0;
        }
        .status-sub {
            font-size: 8pt;
            color: #6e6e6e;
            margin: 1mm 0 0;
        }

        .footer-thanks {
            font-size: 10.5pt;
            font-weight: bold;
            color: #000000;
            margin: 2mm 0 1mm;
            text-align: center;
        }
        .footer-compliance {
            font-size: 7.5pt;
            color: #6e6e6e;
            margin: 0;
            text-align: center;
        }
    </style>
</head>
@php
    $merchantName = $merchant->name ?? 'NYUMBA CEMENT';
    $kraPin = $merchant->kra_pin ?? 'P600004407A';

    $subtotal = (float) $order->total_amount;
    // VAT (16%) inclusive calculation matching standard KRA eTIMS receipts
    $tax = round($subtotal - ($subtotal / 1.16), 2);

    $customerDisplay = $order->customer['name'] ?? ($order->customer['phone'] ?? 'Walk-in Customer');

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
@endphp
<body>
    <div class="container">
        <!-- Logo -->
        <div class="logo-box">
            @if(!empty($logoBase64))
                <img src="{{ $logoBase64 }}" class="logo-img" alt="Evopay" />
            @else
                <img src="{{ public_path('images/logo.png') }}" class="logo-img" alt="Evopay" />
            @endif
        </div>

        <!-- Business Header -->
        <div class="text-center">
            <div class="title">{{ $merchantName }}</div>
            <p class="subtitle">eTIMS Compliant Receipt</p>
            @if(!empty($kraPin))
                <p class="kra-pin">KRA PIN: {{ $kraPin }}</p>
            @endif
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
            @if($order->delivery && !empty($order->delivery['pickup_location_name']))
                <tr>
                    <td class="meta-label">Depot</td>
                    <td class="meta-value">{{ $order->delivery['pickup_location_name'] }}</td>
                </tr>
            @endif
        </table>

        <!-- Items Table -->
        <table class="items-table">
            <thead>
                <tr>
                    <th class="text-left">ITEM</th>
                    <th class="text-right" style="width: 18mm;">QTY</th>
                    <th class="text-right" style="width: 25mm;">TOTAL</th>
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

        <div class="divider-solid" style="border-width: 0.5pt; margin-top: 2mm;"></div>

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
                <td class="bold">TOTAL</td>
                <td class="tot-val bold" style="font-size: 13pt;">KES {{ number_format($subtotal, 2) }}</td>
            </tr>
        </table>

        <!-- QR Code Section -->
        <div class="qr-section">
            @if(!empty($qrBase64))
                <img src="{{ $qrBase64 }}" class="qr-img" alt="QR" />
            @endif
            <p class="qr-caption">Scan to view receipt online</p>
            <p class="status-badge">NON-FISCAL RECEIPT</p>
            <p class="status-sub">Pending eTIMS sync — not a KRA tax invoice.</p>
        </div>

        <div class="divider-light" style="margin-top: 3.5mm;"></div>

        <!-- Footer -->
        <p class="footer-thanks">Thank you for your business!</p>
        <p class="footer-compliance">Evopay Checkout | KRA eTIMS VSCU v2.0.21</p>
    </div>
</body>
</html>