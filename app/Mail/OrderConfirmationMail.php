<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Confirmed — {{ $order->order_number }}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
</head>
@php
    $merchantName = $merchant->name ?? 'Nyumba Cement';
    $merchantLogo = $merchant->logo_url ?? null;
@endphp
<body style="margin: 0; padding: 24px 12px; background-color: #F9FAFB; font-family: 'Instrument Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1A1A1A; -webkit-font-smoothing: antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #E5E7EB; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
        <!-- Merchant Brand Header -->
        <tr>
            <td style="padding: 28px 24px 20px; background: #ffffff; text-align: center; border-bottom: 1px solid #E5E7EB;">
                @if($merchantLogo)
                    <img src="{{ $merchantLogo }}" alt="{{ $merchantName }}" style="height: 38px; max-width: 160px; object-fit: contain; margin-bottom: 8px;">
                @endif
                <h1 style="margin: 0; font-size: 18px; font-weight: 800; color: #1A1A1A; letter-spacing: -0.01em;">
                    {{ $merchantName }}
                </h1>
                <p style="margin: 4px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #E05A26; font-weight: 700;">
                    Order Confirmation & Pickup Pass
                </p>
            </td>
        </tr>

        <!-- Status & Amount (Evopay Theme) -->
        <tr>
            <td style="padding: 24px; text-align: center; background-color: #F9FAFB; border-bottom: 1px solid #E5E7EB;">
                <span style="display: inline-block; padding: 3px 12px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;">
                    ✓ Payment Confirmed
                </span>
                <p style="margin: 14px 0 2px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6B7280; font-weight: 700;">
                    Total Paid
                </p>
                <p style="margin: 0; font-size: 34px; font-weight: 800; color: #E05A26; letter-spacing: -0.02em;">
                    KSh {{ number_format((float)$order->total_amount, 0) }}
                </p>
                <p style="margin: 8px 0 0; font-size: 12px; color: #6B7280;">
                    Order: <strong style="color: #1A1A1A;">{{ $order->order_number }}</strong>
                    @if($order->mpesa_receipt)
                        &nbsp;·&nbsp; M-Pesa: <strong style="color: #047857;">{{ $order->mpesa_receipt }}</strong>
                    @endif
                </p>
            </td>
        </tr>

        <!-- Pickup Depot Details Box -->
        <tr>
            <td style="padding: 24px;">
                <table width="100%" cellpadding="0" cellspacing="0" style="background: #FFFBF9; border: 1.5px solid #FDE6DB; border-radius: 14px; padding: 16px;">
                    <tr>
                        <td>
                            <p style="margin: 0 0 6px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #E05A26;">
                                📍 Collection Depot & Scheduled Date
                            </p>
                            <p style="margin: 0; font-size: 15px; font-weight: 800; color: #1A1A1A;">
                                {{ $delivery['pickup_location_name'] ?? 'Mombasa Cement Limited - Athi River Plant' }}
                            </p>
                            <p style="margin: 4px 0 0; font-size: 12px; color: #6B7280;">
                                {{ $delivery['pickup_location_address'] ?? 'Factory Depot, Athi River' }}
                            </p>
                            <div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed #FDE6DB; font-size: 12px; color: #1A1A1A;">
                                Scheduled Date: <strong style="color: #E05A26; font-size: 13px;">
                                    {{ !empty($delivery['pickup_date']) ? date('l, d F Y', strtotime($delivery['pickup_date'])) : 'To Be Scheduled' }}
                                </strong>
                            </div>
                            @if(!empty($delivery['pickup_notes']))
                                <p style="margin: 6px 0 0; font-size: 11px; color: #6B7280; font-style: italic;">
                                    Pickup Notes: {{ $delivery['pickup_notes'] }}
                                </p>
                            @endif
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <!-- Items Table -->
        <tr>
            <td style="padding: 0 24px 20px;">
                <p style="margin: 0 0 10px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #6B7280;">
                    Materials Summary
                </p>
                <table width="100%" cellpadding="8" cellspacing="0" style="font-size: 13px; border-collapse: collapse;">
                    <thead>
                        <tr style="border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 11px; text-transform: uppercase; text-align: left;">
                            <th style="padding-left: 0;">Item</th>
                            <th style="text-align: center;">Qty</th>
                            <th style="text-align: right; padding-right: 0;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach(($items ?? []) as $it)
                            <tr style="border-bottom: 1px solid #F3F4F6;">
                                <td style="padding-left: 0;">
                                    <strong style="color: #1A1A1A;">{{ $it['productName'] ?? 'Product' }}</strong>
                                    @if(!empty($it['unitLabel']))
                                        <div style="font-size: 11px; color: #6B7280;">{{ $it['unitLabel'] }}</div>
                                    @endif
                                </td>
                                <td style="text-align: center; color: #1A1A1A; font-weight: 600;">
                                    {{ $it['qty'] ?? 1 }}
                                </td>
                                <td style="text-align: right; padding-right: 0; font-weight: 700; color: #1A1A1A;">
                                    KSh {{ number_format((float)($it['lineTotal'] ?? 0), 0) }}
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </td>
        </tr>

        <!-- View Receipt Button -->
        <tr>
            <td style="padding: 0 24px 24px; text-align: center;">
                <a href="{{ $receiptUrl }}" target="_blank" style="display: block; background: #1A1A1A; color: #ffffff; text-decoration: none; padding: 14px 20px; border-radius: 12px; font-size: 13px; font-weight: 700;">
                    View & Print Official Receipt →
                </a>
            </td>
        </tr>

        <!-- Evopay Branded Footer -->
        <tr>
            <td style="padding: 20px 24px; background-color: #F9FAFB; border-top: 1px solid #E5E7EB; font-size: 11px; color: #6B7280; text-align: center; line-height: 1.6;">
                <p style="margin: 0 0 4px; font-weight: 700; color: #1A1A1A;">
                    Customer Support: +254 790 200 200 · sales@tuffsteel.co.ke
                </p>
                <p style="margin: 0; color: #9CA3AF; font-size: 10px;">
                    Powered by <strong style="color: #1A1A1A;">Evopay Checkout</strong> · Secure Payment Infrastructure
                </p>
            </td>
        </tr>
    </table>
</body>
</html>