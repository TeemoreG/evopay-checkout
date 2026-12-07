<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receipt — {{ $order->order_number }}</title>
</head>
@php
    $merchantName = $merchant->name ?? 'Nyumba Cement';
    $supportPhone = $merchant->support_phone ?? '+254 790 200 200';
    $supportEmail = $merchant->support_email ?? 'sales@tuffsteel.co.ke';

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
        'confirmed' => 'COLLECTION SCHEDULE CONFIRMED',
        'rescheduled' => 'COLLECTION DATE UPDATED BY DEPOT',
        default => 'PENDING DEPOT SCHEDULE CONFIRMATION',
    };
@endphp
<body style="margin: 0; padding: 24px 12px; background-color: #F9FAFB; font-family: 'Instrument Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #1A1A1A; -webkit-font-smoothing: antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 500px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 16px; overflow: hidden;">
        <!-- Top Brand Accent -->
        <tr>
            <td style="height: 4px; background-color: #E05A26; font-size: 0; line-height: 0;">&nbsp;</td>
        </tr>

        <!-- Header matching PDF receipt -->
        <tr>
            <td style="padding: 28px 24px 18px; text-align: center;">
                <img src="{{ $logoUrl }}" alt="Evopay" style="height: 30px; width: auto; display: inline-block; margin-bottom: 10px;">
                <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #1A1A1A; text-transform: uppercase; letter-spacing: 0.02em;">
                    {{ $merchantName }}
                </h1>
                <p style="margin: 4px 0 0; font-size: 12px; color: #6B7280; font-weight: 500;">
                    Official Payment Receipt &amp; Collection Pass
                </p>
                <p style="margin: 2px 0 0; font-size: 12px; color: #6B7280;">
                    {{ $depotName }}
                </p>
            </td>
        </tr>

        <!-- Solid Rule -->
        <tr>
            <td style="padding: 0 24px;">
                <div style="border-top: 1.5px solid #1A1A1A;"></div>
            </td>
        </tr>

        <!-- Key-Value Metadata -->
        <tr>
            <td style="padding: 16px 24px;">
                <table role="presentation" width="100%" cellpadding="4" cellspacing="0" style="font-size: 13px; color: #1A1A1A;">
                    <tr>
                        <td style="color: #6B7280; padding: 3px 0;">Order</td>
                        <td style="text-align: right; font-weight: 700; padding: 3px 0;">{{ $order->order_number }}</td>
                    </tr>
                    <tr>
                        <td style="color: #6B7280; padding: 3px 0;">Customer</td>
                        <td style="text-align: right; font-weight: 600; padding: 3px 0;">
                            {{ $order->customer['name'] ?? 'Customer' }}
                            @if(!empty($order->customer['phone']))
                                · {{ $order->customer['phone'] }}
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td style="color: #6B7280; padding: 3px 0;">Date</td>
                        <td style="text-align: right; font-weight: 600; padding: 3px 0;">
                            {{ $order->created_at ? $order->created_at->format('d M Y H:i') : now()->format('d M Y H:i') }}
                        </td>
                    </tr>
                    <tr>
                        <td style="color: #6B7280; padding: 3px 0;">Payment</td>
                        <td style="text-align: right; font-weight: 600; padding: 3px 0;">{{ $paymentLabel }}</td>
                    </tr>
                    <tr>
                        <td style="color: #6B7280; padding: 3px 0;">
                            {{ $order->confirmed_pickup_date ? 'Confirmed Pickup' : 'Requested Pickup' }}
                        </td>
                        <td style="text-align: right; font-weight: 700; color: #E05A26; padding: 3px 0;">{{ $displayDate }}</td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Itemized Table -->
        <tr>
            <td style="padding: 4px 24px 16px;">
                <table role="presentation" width="100%" cellpadding="6" cellspacing="0" style="font-size: 13px; border-collapse: collapse;">
                    <thead>
                        <tr style="border-bottom: 1.5px solid #1A1A1A; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #1A1A1A;">
                            <th style="text-align: left; padding: 6px 0;">ITEM</th>
                            <th style="text-align: center; padding: 6px 8px;">QTY</th>
                            <th style="text-align: right; padding: 6px 0;">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach(($items ?? []) as $it)
                            <tr style="border-bottom: 1px solid #F3F4F6;">
                                <td style="padding: 8px 0; color: #1A1A1A;">
                                    <span style="font-weight: 600;">{{ $it['productName'] ?? 'Product' }}</span>
                                    @if(!empty($it['unitLabel']))
                                        <div style="font-size: 11px; color: #6B7280;">{{ $it['unitLabel'] }}</div>
                                    @endif
                                </td>
                                <td style="text-align: center; padding: 8px; color: #1A1A1A; font-weight: 600;">
                                    {{ $it['qty'] ?? 1 }}
                                </td>
                                <td style="text-align: right; padding: 8px 0; color: #1A1A1A; font-weight: 600;">
                                    {{ number_format((float)($it['lineTotal'] ?? 0), 2) }}
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>

                <!-- Totals -->
                <table role="presentation" width="100%" cellpadding="4" cellspacing="0" style="margin-top: 10px; border-top: 1px solid #E5E7EB; font-size: 13px;">
                    <tr>
                        <td style="color: #6B7280; padding-top: 8px;">Subtotal</td>
                        <td style="text-align: right; font-weight: 600; padding-top: 8px;">
                            KES {{ number_format((float)$order->total_amount, 2) }}
                        </td>
                    </tr>
                    <tr>
                        <td style="color: #6B7280; padding-bottom: 8px;">Store Pickup</td>
                        <td style="text-align: right; font-weight: 600; padding-bottom: 8px;">FREE</td>
                    </tr>
                    <tr>
                        <td style="border-top: 1.5px solid #1A1A1A; padding-top: 10px; font-size: 16px; font-weight: 800; color: #1A1A1A;">
                            TOTAL
                        </td>
                        <td style="border-top: 1.5px solid #1A1A1A; padding-top: 10px; text-align: right; font-size: 18px; font-weight: 800; color: #1A1A1A;">
                            KES {{ number_format((float)$order->total_amount, 2) }}
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Centered QR Code & Schedule Status -->
        <tr>
            <td style="padding: 12px 24px 20px; text-align: center;">
                <img src="{{ $qrUrl }}" alt="QR Receipt" style="width: 124px; height: 124px; display: inline-block; margin-bottom: 8px;">
                <p style="margin: 0 0 8px; font-size: 12px; color: #6B7280;">
                    Scan to view PDF receipt online
                </p>
                <p style="margin: 0; font-size: 13px; font-weight: 800; color: #E05A26; letter-spacing: 0.02em;">
                    {{ $statusHeadline }}
                </p>
                <p style="margin: 4px 0 0; font-size: 11px; color: #6B7280;">
                    @if(!empty($order->schedule_notes))
                        Depot Note: {{ $order->schedule_notes }}
                    @elseif($schedStatus === 'requested')
                        Collection requested for {{ $displayDate }} — depot confirmation will follow shortly.
                    @else
                        Depot Address: {{ $depotAddress }}
                    @endif
                </p>

                <div style="margin-top: 16px;">
                    <a href="{{ $receiptUrl }}" target="_blank" style="display: block; background-color: #1A1A1A; color: #FFFFFF; text-decoration: none; padding: 13px 18px; border-radius: 10px; font-size: 13px; font-weight: 700;">
                        Open Official PDF Receipt
                    </a>
                </div>

                @if(!empty($mapsUrl))
                    <div style="margin-top: 10px;">
                        <a href="{{ $mapsUrl }}" target="_blank" style="font-size: 12px; font-weight: 700; color: #E05A26; text-decoration: none;">
                            See collection point on Google Maps
                        </a>
                    </div>
                @endif
            </td>
        </tr>

        <!-- Footer -->
        <tr>
            <td style="padding: 16px 24px 22px; border-top: 1px solid #E5E7EB; text-align: center; background-color: #F9FAFB;">
                <p style="margin: 0 0 4px; font-size: 13px; font-weight: 800; color: #1A1A1A;">
                    Thank you for your business!
                </p>
                <p style="margin: 0; font-size: 11px; color: #6B7280;">
                    {{ $merchantName }} · {{ $supportPhone }} · {{ $supportEmail }}
                </p>
                <p style="margin: 4px 0 0; font-size: 10px; color: #9CA3AF;">
                    Powered by Evopay Checkout
                </p>
            </td>
        </tr>
    </table>
</body>
</html>