<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receipt — {{ $order->order_number }}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 24px 12px;
            background: #F9FAFB;
            font-family: 'Instrument Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #1A1A1A;
            -webkit-font-smoothing: antialiased;
        }
        .receipt-card {
            max-width: 480px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 24px;
            border: 1px solid #E5E7EB;
            padding: 30px 24px;
            box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05);
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #E05A26;
            padding-bottom: 18px;
            margin-bottom: 18px;
        }
        .merchant-logo {
            height: 42px;
            max-width: 160px;
            object-fit: contain;
            margin-bottom: 8px;
        }
        .header h1 {
            margin: 0;
            font-size: 19px;
            font-weight: 800;
            letter-spacing: -0.01em;
            color: #1A1A1A;
        }
        .header p {
            margin: 4px 0 0;
            font-size: 11px;
            color: #E05A26;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
        }
        .badge {
            display: inline-block;
            padding: 3px 10px;
            background: #ecfdf5;
            color: #047857;
            border: 1px solid #a7f3d0;
            border-radius: 999px;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
        }
        .total-box {
            text-align: center;
            padding: 16px 0;
            border-bottom: 1px solid #F3F4F6;
        }
        .total-box .amount {
            font-size: 34px;
            font-weight: 900;
            color: #E05A26;
            margin: 4px 0 0;
            letter-spacing: -0.02em;
        }
        .meta-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            padding: 16px 0;
            border-bottom: 1px solid #F3F4F6;
            font-size: 12px;
        }
        .meta-grid .label {
            color: #6B7280;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            margin-bottom: 2px;
        }
        .meta-grid .val {
            font-weight: 700;
            color: #1A1A1A;
            word-break: break-all;
        }
        .pickup-box {
            background: #FFFBF9;
            border: 1.5px solid #FDE6DB;
            border-radius: 14px;
            padding: 15px;
            margin: 16px 0;
            font-size: 12px;
        }
        .pickup-box .title {
            color: #E05A26;
            font-weight: 800;
            text-transform: uppercase;
            font-size: 10px;
            letter-spacing: 0.06em;
            margin: 0 0 4px;
        }
        .pickup-box .name {
            font-size: 14px;
            font-weight: 800;
            color: #1A1A1A;
            margin: 0;
        }
        .pickup-box .date {
            margin-top: 8px;
            padding-top: 8px;
            border-top: 1px dashed #FDE6DB;
            font-size: 12px;
            color: #1A1A1A;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
            margin-top: 12px;
        }
        th {
            text-align: left;
            padding: 8px 0;
            color: #6B7280;
            font-size: 10px;
            text-transform: uppercase;
            border-bottom: 1px solid #E5E7EB;
        }
        td {
            padding: 8px 0;
            border-bottom: 1px solid #F9FAFB;
        }
        .actions {
            margin-top: 24px;
            display: flex;
            gap: 10px;
        }
        .btn {
            flex: 1;
            padding: 13px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 700;
            text-align: center;
            text-decoration: none;
            cursor: pointer;
            border: none;
            transition: opacity 0.2s;
        }
        .btn-print {
            background: #1A1A1A;
            color: #ffffff;
        }
        .btn-shop {
            background: #ffffff;
            color: #1A1A1A;
            border: 1px solid #E5E7EB;
        }
        .footer {
            margin-top: 22px;
            text-align: center;
            font-size: 11px;
            color: #9CA3AF;
            border-top: 1px solid #F3F4F6;
            padding-top: 14px;
            line-height: 1.5;
        }

        @media print {
            body { background: #ffffff; padding: 0; }
            .receipt-card { border: none; box-shadow: none; padding: 0; max-width: 100%; }
            .actions { display: none !important; }
        }
    </style>
</head>
@php
    $merchantName = $merchant->name ?? 'Nyumba Cement';
    $merchantLogo = $merchant->logo_url ?? null;
@endphp
<body>
    <div class="receipt-card">
        <!-- Merchant Branding Header -->
        <div class="header">
            @if($merchantLogo)
                <img src="{{ $merchantLogo }}" alt="{{ $merchantName }}" class="merchant-logo"><br>
            @endif
            <span class="badge">Official Receipt</span>
            <h1 style="margin-top: 8px;">{{ $merchantName }}</h1>
            <p>Authorized Collection Pass</p>
        </div>

        <div class="total-box">
            <span class="badge" style="background:#ecfdf5; color:#047857; border-color:#a7f3d0;">
                ✓ {{ strtoupper($order->status) }}
            </span>
            <div class="amount">
                KSh {{ number_format((float)$order->total_amount, 0) }}
            </div>
            <div style="font-size: 11px; color: #6B7280; margin-top: 4px;">
                Paid on {{ $order->created_at ? $order->created_at->format('d M Y, h:i A') : 'Today' }}
            </div>
        </div>

        <div class="meta-grid">
            <div>
                <div class="label">Order Number</div>
                <div class="val">{{ $order->order_number }}</div>
            </div>
            <div style="text-align: right;">
                <div class="label">M-Pesa Receipt</div>
                <div class="val" style="color: #047857;">{{ $order->mpesa_receipt ?: 'Verified' }}</div>
            </div>
            <div>
                <div class="label">Customer</div>
                <div class="val">{{ $order->customer['name'] ?? 'Customer' }}</div>
            </div>
            <div style="text-align: right;">
                <div class="label">Phone</div>
                <div class="val">{{ $order->customer['phone'] ?? '—' }}</div>
            </div>
        </div>

        <!-- Collection Depot Details -->
        <div class="pickup-box">
            <div class="title">📍 Collection Depot</div>
            <p class="name">{{ $order->delivery['pickup_location_name'] ?? 'Mombasa Cement Limited - Athi River Plant' }}</p>
            <div style="color: #6B7280; font-size: 11px; margin-top: 2px;">
                {{ $order->delivery['pickup_location_address'] ?? 'Factory Depot, Athi River' }}
            </div>
            <div class="date">
                Scheduled Pickup: <strong style="color: #E05A26;">{{ !empty($order->delivery['pickup_date']) ? date('l, d M Y', strtotime($order->delivery['pickup_date'])) : 'To Be Scheduled' }}</strong>
            </div>
            @if(!empty($order->delivery['pickup_notes']))
                <div style="margin-top: 6px; font-size: 11px; font-style: italic; color: #6B7280;">
                    Pickup Notes: {{ $order->delivery['pickup_notes'] }}
                </div>
            @endif
        </div>

        <!-- Items Table -->
        <table>
            <thead>
                <tr>
                    <th>Item</th>
                    <th style="text-align: center;">Qty</th>
                    <th style="text-align: right;">Total</th>
                </tr>
            </thead>
            <tbody>
                @foreach(($order->items ?? []) as $it)
                    <tr>
                        <td>
                            <strong>{{ $it['productName'] ?? 'Product' }}</strong>
                            @if(!empty($it['unitLabel']))
                                <div style="font-size: 10px; color: #6B7280;">{{ $it['unitLabel'] }}</div>
                            @endif
                        </td>
                        <td style="text-align: center; font-weight: 600;">{{ $it['qty'] ?? 1 }}</td>
                        <td style="text-align: right; font-weight: 700;">
                            KSh {{ number_format((float)($it['lineTotal'] ?? 0), 0) }}
                        </td>
                    </tr>
                @endforeach
                <tr>
                    <td colspan="2" style="font-weight: 700; padding-top: 10px; border-top: 1px solid #E5E7EB;">Store Pickup</td>
                    <td style="text-align: right; font-weight: 700; color: #047857; padding-top: 10px; border-top: 1px solid #E5E7EB;">FREE</td>
                </tr>
                <tr>
                    <td colspan="2" style="font-size: 13px; font-weight: 800; padding-top: 8px;">Total Paid</td>
                    <td style="text-align: right; font-size: 16px; font-weight: 800; color: #E05A26; padding-top: 8px;">
                        KSh {{ number_format((float)$order->total_amount, 0) }}
                    </td>
                </tr>
            </tbody>
        </table>

        <!-- Actions -->
        <div class="actions">
            <button type="button" class="btn btn-print" onclick="window.print()">
                🖨️ Print / Save PDF
            </button>
            <a href="/shop" class="btn btn-shop">
                Back to Store
            </a>
        </div>

        <div class="footer">
            Present this pass at the loading dispatch bay.<br>
            Customer Care: +254 790 200 200 &middot; sales@tuffsteel.co.ke<br>
            Powered by <strong style="color: #1A1A1A;">Evopay Checkout</strong>
        </div>
    </div>
</body>
</html>