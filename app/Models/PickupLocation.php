<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class PickupLocation extends Model
{
    protected $fillable = [
        'company_name',
        'name',
        'slug',
        'subtitle',
        'address',
        'google_maps_url',
        'latitude',
        'longitude',
        'contact_phone',
        'operating_hours',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function getResolvedMapsUrlAttribute(): string
    {
        if (!empty($this->google_maps_url)) {
            return $this->google_maps_url;
        }

        if ($this->latitude && $this->longitude) {
            return "https://www.google.com/maps/search/?api=1&query={$this->latitude},{$this->longitude}";
        }

        return 'https://www.google.com/maps/search/?api=1&query=' . urlencode($this->address ?: $this->name);
    }
}