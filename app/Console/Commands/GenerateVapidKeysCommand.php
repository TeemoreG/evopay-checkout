<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Minishlink\WebPush\VAPID;
use Symfony\Component\Process\Process;

class GenerateVapidKeysCommand extends Command
{
    protected $signature = 'webpush:vapid';

    protected $description = 'Generate a VAPID keypair for native Web Push notifications';

    public function handle(): int
    {
        $this->ensureWindowsOpenSslConf();

        $keys = null;

        if (class_exists(VAPID::class)) {
            try {
                $keys = VAPID::createVapidKeys();
            } catch (\Throwable $e) {
                $this->warn('PHP OpenSSL EC keygen unavailable on this machine (' . $e->getMessage() . '). Trying Node.js P-256 fallback...');
            }
        }

        if (!$keys) {
            $keys = $this->generateWithNode();
        }

        if (!$keys || empty($keys['publicKey']) || empty($keys['privateKey'])) {
            $this->error('Could not generate VAPID keys. On Windows, ensure OPENSSL_CONF points to openssl.cnf or Node.js is in PATH, or run this command on cPanel.');
            return self::FAILURE;
        }

        $this->newLine();
        $this->info('Add these lines to your .env file (locally and on cPanel):');
        $this->newLine();
        $this->line('VAPID_SUBJECT="mailto:support@evopay.africa"');
        $this->line('VAPID_PUBLIC_KEY=' . $keys['publicKey']);
        $this->line('VAPID_PRIVATE_KEY=' . $keys['privateKey']);
        $this->newLine();

        return self::SUCCESS;
    }

    private function ensureWindowsOpenSslConf(): void
    {
        if (PHP_OS_FAMILY !== 'Windows' || getenv('OPENSSL_CONF')) {
            return;
        }

        $phpDir = dirname(PHP_BINARY);
        $candidates = [
            $phpDir . DIRECTORY_SEPARATOR . 'extras' . DIRECTORY_SEPARATOR . 'ssl' . DIRECTORY_SEPARATOR . 'openssl.cnf',
            $phpDir . DIRECTORY_SEPARATOR . 'openssl.cnf',
            'C:\\xampp\\apache\\conf\\openssl.cnf',
            'C:\\xampp\\php\\extras\\ssl\\openssl.cnf',
        ];

        foreach ($candidates as $path) {
            if (is_file($path)) {
                putenv("OPENSSL_CONF={$path}");
                $_ENV['OPENSSL_CONF'] = $path;
                break;
            }
        }
    }

    private function generateWithNode(): ?array
    {
        $script = <<<'JS'
const crypto = require('crypto');
const ecdh = crypto.createECDH('prime256v1');
ecdh.generateKeys();
const pub = ecdh.getPublicKey();
const rawPriv = ecdh.getPrivateKey();
const priv = rawPriv.length < 32
    ? Buffer.concat([Buffer.alloc(32 - rawPriv.length), rawPriv])
    : rawPriv.subarray(rawPriv.length - 32);
console.log(JSON.stringify({
    publicKey: pub.toString('base64url'),
    privateKey: priv.toString('base64url'),
}));
JS;

        $process = new Process(['node', '-e', $script]);
        $process->run();

        if (!$process->isSuccessful()) {
            return null;
        }

        $decoded = json_decode(trim($process->getOutput()), true);
        return is_array($decoded) ? $decoded : null;
    }
}