<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Receipt — {{ $order->order_number }}</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 18mm;
        }
        * {
            box-sizing: border-box;
        }
        body {
            margin: 0;
            padding: 0;
            font-family: 'DejaVu Sans', Helvetica, Arial, sans-serif;
            color: #1A1A1A;
            background: #FFFFFF;
            font-size: 12px;
            line-height: 1.45;
        }
        .sheet {
            width: 100%;
            max-width: 460px;
            margin: 0 auto;
        }
        .header {
            text-align: center;
            padding-bottom: 14px;
            border-bottom: 1.5px solid #1A1A1A;
        }
        .evopay-logo {
            height: 34px;
            margin-bottom: 8px;
        }
        .business-name {
            margin: 0;
            font-size: 20px;
            font-weight: 700;
            letter-spacing: 0.4px;
            text-transform: uppercase;
            color: #1A1A1A;
        }
        .subtitle {
            margin: 4px 0 0;
            font-size: 11px;
            color: #555555;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            margin: 14px 0;
            font-size: 12px;
        }
        .meta-table td {
            padding: 3px 0;
            vertical-align: top;
        }
        .meta-label {
            color: #555555;
            width: 40%;
        }
        .meta-value {
            text-align: right;
            font-weight: 700;
            color: #1A1A1A;
        }
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
            font-size: 12px;
        }
        .items-table th {
            padding: 7px 0;
            border-bottom: 1.5px solid #1A1A1A;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.4px;
            color: #1A1A1A;
        }
        .items-table td {
            padding: 8px 0;
            border-bottom: 1px solid #F0F0F0;
            vertical-align: top;
        }
        .item-unit {
            font-size: 10px;
            color: #6B7280;
            margin-top: 2px;
        }
        .totals-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
            border-top: 1px solid #D1D5DB;
            font-size: 12px;
        }
        .totals-table td {
            padding: 4px 0;
        }
        .totals-label {
            color: #555555;
        }
        .totals-value {
            text-align: right;
            font-weight: 700;
        }
        .grand-row td {
            padding-top: 10px;
            border-top: 1.5px solid #1A1A1A;
            font-size: 17px;
            font-weight: 700;
            color: #1A1A1A;
        }
        .qr-block {
            text-align: center;
            margin-top: 22px;
            padding-bottom: 16px;
            border-bottom: 1px solid #E5E7EB;
        }
        .qr-img {
            width: 128px;
            height: 128px;
            margin-bottom: 8px;
        }
        .qr-caption {
            margin: 0 0 6px;
            font-size: 11px;
            color: #555555;
        }
        .status-notice {
            margin: 0;
            font-size: 13px;
            font-weight: 700;
            color: #E05A26;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .status-sub {
            margin: 4px 0 0;
            font-size: 10px;
            color: #6B7280;
        }
        .footer {
            text-align: center;
            padding-top: 14px;
            font-size: 11px;
            color: #555555;
        }
        .footer-thanks {
            margin: 0 0 4px;
            font-size: 14px;
            font-weight: 700;
            color: #1A1A1A;
        }
        .footer-brand {
            margin: 0;
            font-size: 10px;
            color: #6B7280;
        }
    </style>
</head>
@php
    $merchantName = $merchant->name ?? 'Nyumba Cement';
    $supportPhone = $merchant->support_phone ?? '+254 790 200 200';
    $supportEmail = $merchant->support_email ?? 'sales@tuffsteel.co.ke';

    $delivery = $order->delivery ?? [];
    $depotName = $delivery['pickup_location_name'] ?? 'Mombasa Cement Limited - Athi River Plant';
    $depotAddress = $delivery['pickup_location_address'] ?? 'Factory Depot, Athi River';

    $schedStatus = $order->schedule_status ?? 'requested';
    $displayDateRaw = $order->confirmed_pickup_date
        ? $order->confirmed_pickup_date->format('Y-m-d')
        : ($order->requested_pickup_date
            ? $order->requested_pickup_date->format('Y-m-d')
            : ($delivery['pickup_date'] ?? null));
    $displayDate = $displayDateRaw ? date('d M Y', strtotime($displayDateRaw)) : 'To be scheduled';

    $methodRaw = strtolower((string) ($order->payment_method ?? ''));
    $paymentLabel = str_contains($methodRaw, 'mpesa')
        ? 'M-Pesa'
        : (str_contains($methodRaw, 'airtel')
            ? 'Airtel Money'
            : (str_contains($methodRaw, 'card') || str_contains($methodRaw, 'mpgs') ? 'Card' : 'Evopay'));
    if ($order->mpesa_receipt) {
        $paymentLabel .= ' · ' . $order->mpesa_receipt;
    }

    $statusHeadline = match ($schedStatus) {
        'confirmed' => 'COLLECTION CONFIRMED · ' . strtoupper($displayDate),
        'rescheduled' => 'SCHEDULE UPDATED · ' . strtoupper($displayDate),
        default => 'PENDING DEPOT CONFIRMATION',
    };
@endphp
<body>
    <div class="sheet">
        <!-- Brand Header -->
        <div class="header">
            @if(!empty($logoBase64))
                <img src="{{ $logoBase64 }}" alt="Evopay" class="evopay-logo"><br>
            @endif
            <h1 class="business-name">{{ $merchantName }}</h1>
            <p class="subtitle">Official Payment Receipt &amp; Collection Pass</p>
            <p class="subtitle">{{ $depotName }}</p>
        </div>

        <!-- Metadata -->
        <table class="meta-table">
            <tr>
                <td class="meta-label">Order</td>
                <td class="meta-value">{{ $order->order_number }}</td>
            </tr>
            <tr>
                <td class="meta-label">Customer</td>
                <td class="meta-value">
                    {{ $order->customer['name'] ?? 'Customer' }}
                    @if(!empty($order->customer['phone']))
                        · {{ $order->customer['phone'] }}
                    @endif
                </td>
            </tr>
            <tr>
                <td class="meta-label">Date</td>
                <td class="meta-value">{{ $order->created_at ? $order->created_at->format('d M Y H:i') : now()->format('d M Y H:i') }}</td>
            </tr>
            <tr>
                <td class="meta-label">Payment</td>
                <td class="meta-value">{{ $paymentLabel }}</td>
            </tr>
            <tr>
                <td class="meta-label">{{ $order->confirmed_pickup_date ? 'Confirmed Pickup' : 'Requested Pickup' }}</td>
                <td class="meta-value">{{ $displayDate }}</td>
            </tr>
            <tr>
                <td class="meta-label">Depot Address</td>
                <td class="meta-value">{{ $depotAddress }}</td>
            </tr>
        </table>

        <!-- Items -->
        <table class="items-table">
            <thead>
                <tr>
                    <th style="text-align: left;">ITEM</th>
                    <th style="text-align: center; width: 60px;">QTY</th>
                    <th style="text-align: right; width: 110px;">TOTAL</th>
                </tr>
            </thead>
            <tbody>
                @foreach(($order->items ?? []) as $it)
                    <tr>
                        <td>
                            <div style="font-weight: 700;">{{ $it['productName'] ?? 'Product' }}</div>
                            @if(!empty($it['unitLabel']))
                                <div class="item-unit">{{ $it['unitLabel'] }}</div>
                            @endif
                        </td>
                        <td style="text-align: center; font-weight: 700;">{{ $it['qty'] ?? 1 }}</td>
                        <td style="text-align: right; font-weight: 700;">{{ number_format((float)($it['lineTotal'] ?? 0), 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <!-- Totals -->
        <table class="totals-table">
            <tr>
                <td class="totals-label" style="padding-top: 8px;">Subtotal</td>
                <td class="totals-value" style="padding-top: 8px;">KES {{ number_format((float)$order->total_amount, 2) }}</td>
            </tr>
            <tr>
                <td class="totals-label" style="padding-bottom: 8px;">Store Pickup</td>
                <td class="totals-value" style="padding-bottom: 8px;">FREE</td>
            </tr>
            <tr class="grand-row">
                <td>TOTAL</td>
                <td style="text-align: right;">KES {{ number_format((float)$order->total_amount, 2) }}</td>
            </tr>
        </table>

        <!-- QR Verification & Schedule Status -->
        <div class="qr-block">
            @if(!empty($qrBase64))
                <img src="{{ $qrBase64 }}" alt="QR Receipt" class="qr-img"><br>
            @endif
            <p class="qr-caption">Scan to verify receipt online · {{ $receiptUrl }}</p>
            <p class="status-notice">{{ $statusHeadline }}</p>
            <p class="status-sub">
                @if(!empty($order->schedule_notes))
                    Depot Note: {{ $order->schedule_notes }}
                @elseif($schedStatus === 'requested')
                    Requested for {{ $displayDate }} — depot confirmation will be sent via SMS &amp; Email.
                @else
                    Present this receipt pass at the loading dispatch bay.
                @endif
            </p>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p class="footer-thanks">Thank you for your business!</p>
            <p class="footer-brand">
                {{ $merchantName }} · {{ $supportPhone }} · {{ $supportEmail }} | Powered by Evopay Checkout
            </p>
        </div>
    </div>
</body>
</html>