<?php

namespace App\Mail;

use App\Models\Order;
use App\Models\Setting;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class OrderConfirmationMail extends Mailable
{
    use Queueable, SerializesModels;

    public Order $order;

    public function __construct(Order $order)
    {
        $this->order = $order->loadMissing('pickupLocation');
    }

    public function envelope(): Envelope
    {
        $subjectPrefix = match ($this->order->schedule_status) {
            'confirmed' => 'Collection Confirmed',
            'rescheduled' => 'Collection Date Updated',
            default => 'Payment Receipt',
        };

        return new Envelope(
            subject: "{$subjectPrefix} · {$this->order->order_number}",
        );
    }

    public function content(): Content
    {
        $receiptUrl = route('shop.receipt.show', ['order' => $this->order->order_number]);

        return new Content(
            view: 'emails.order-confirmation',
            with: [
                'order' => $this->order,
                'merchant' => $this->shopBrand(),
                'items' => $this->order->items ?? [],
                'delivery' => $this->order->delivery ?? [],
                'receiptUrl' => $receiptUrl,
                'qrUrl' => 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' . urlencode($receiptUrl),
                'logoUrl' => url('/images/logo.png'),
                'mapsUrl' => $this->order->pickupLocation?->google_maps_url
                    ?? ($this->order->delivery['google_maps_url'] ?? null),
            ],
        );
    }

    public function attachments(): array
    {
        if (!class_exists(\Barryvdh\DomPDF\Facade\Pdf::class)) {
            return [];
        }

        try {
            $receiptUrl = route('shop.receipt.show', ['order' => $this->order->order_number]);
            $logoPath = public_path('images/logo.png');
            $logoBase64 = file_exists($logoPath)
                ? 'data:image/png;base64,' . base64_encode(file_get_contents($logoPath))
                : null;

            $qrBase64 = Cache::remember("receipt_qr_{$this->order->order_number}", now()->addDay(), function () use ($receiptUrl) {
                try {
                    $qrRes = Http::timeout(4)->get('https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' . urlencode($receiptUrl));
                    if ($qrRes->successful() && $qrRes->body()) {
                        return 'data:image/png;base64,' . base64_encode($qrRes->body());
                    }
                } catch (\Throwable $e) {
                    return null;
                }
                return null;
            });

            $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('receipts.show', [
                'order' => $this->order,
                'merchant' => $this->shopBrand(),
                'receiptUrl' => $receiptUrl,
                'logoBase64' => $logoBase64,
                'qrBase64' => $qrBase64,
            ])->setPaper('a4', 'portrait');

            return [
                Attachment::fromData(fn () => $pdf->output(), "Evopay-Receipt-{$this->order->order_number}.pdf")
                    ->withMime('application/pdf'),
            ];
        } catch (\Throwable $e) {
            Log::warning("Failed generating PDF attachment for {$this->order->order_number}: " . $e->getMessage());
            return [];
        }
    }

    private function shopBrand(): object
    {
        return (object) [
            'name' => Setting::get('shop_name', 'Nyumba Cement'),
            'logo_url' => Setting::get('shop_logo_url'),
            'support_phone' => Setting::get('shop_support_phone', '+254 790 200 200'),
            'support_email' => Setting::get('shop_support_email', 'sales@tuffsteel.co.ke'),
        ];
    }
}