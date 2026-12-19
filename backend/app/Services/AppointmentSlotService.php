<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

class AppointmentSlotService
{
    /**
     * Standard daily clinic booking times in UTC: [hour, minute].
     *
     * @var list<array{0: int, 1: int}>
     */
    private const DAILY_SLOTS = [
        [9, 0],
        [14, 30],
    ];

    private const SLOT_WINDOW_START_DAYS = 2;

    private const SLOT_WINDOW_END_DAYS = 6;

    private const MAX_BOOKING_HORIZON_DAYS = 90;

    /**
     * Generate available ISO-8601 UTC slots for a doctor from day +2 to day +6.
     *
     * @return list<string>
     */
    public function availableSlots(User $doctor, ?CarbonInterface $now = null): array
    {
        $base = ($now !== null ? CarbonImmutable::instance($now) : CarbonImmutable::now('UTC'))->utc();
        $candidates = [];

        for ($day = self::SLOT_WINDOW_START_DAYS; $day <= self::SLOT_WINDOW_END_DAYS; $day++) {
            $date = $base->addDays($day);
            foreach (self::DAILY_SLOTS as [$hour, $minute]) {
                $candidates[] = $date->setTime($hour, $minute, 0, 0);
            }
        }

        $first = $candidates[0];
        $last = $candidates[count($candidates) - 1];

        $booked = Appointment::query()
            ->where('doctor_id', $doctor->id)
            ->where('status', Appointment::STATUS_PLANNED)
            ->whereBetween('starts_at', [$first, $last])
            ->pluck('starts_at')
            ->map(static fn (mixed $value): string => CarbonImmutable::parse((string) $value, 'UTC')->utc()->format('Y-m-d H:i'))
            ->all();

        $available = [];
        foreach ($candidates as $slot) {
            if (! in_array($slot->format('Y-m-d H:i'), $booked, true)) {
                $available[] = $slot->toIso8601ZuluString();
            }
        }

        return $available;
    }

    /**
     * Validate that a requested appointment time is one of the clinic's daily slots
     * (the same ones /slots offers), in the future and within the booking horizon.
     */
    public function isValidBookingTime(CarbonInterface $startsAt, ?CarbonInterface $now = null): bool
    {
        $reference = ($now !== null ? CarbonImmutable::instance($now) : CarbonImmutable::now('UTC'))->utc();
        $target = CarbonImmutable::instance($startsAt)->utc();

        if ($target->second !== 0 || ! in_array([$target->hour, $target->minute], self::DAILY_SLOTS, true)) {
            return false;
        }

        return $target->greaterThan($reference->addHour())
            && $target->lessThanOrEqualTo($reference->addDays(self::MAX_BOOKING_HORIZON_DAYS));
    }

    public function hasConflict(User $doctor, CarbonInterface $startsAt): bool
    {
        $target = CarbonImmutable::instance($startsAt)->utc()->setSeconds(0);

        return Appointment::query()
            ->where('doctor_id', $doctor->id)
            ->where('status', Appointment::STATUS_PLANNED)
            ->where('starts_at', $target)
            ->exists();
    }
}
