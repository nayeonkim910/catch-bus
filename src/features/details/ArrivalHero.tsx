import { Accessibility } from 'lucide-react';
import { BusIcon } from '@shared/components/ui/BusIcon';
import type { ArrivalVehicle, BusArrival } from '@shared/types/bus';
import { formatArrivalTime } from '@shared/utils/arrival';
import { getCrowdedness } from '@shared/utils/crowdedness';
import { getNoArrivalLabel, isArrivalImminent } from './arrivalCardStatus';

// 경기버스 도착정보 API에서 remainSeatCnt1/2를 제공하는 routeTypeCd 목록.
const SEAT_DATA_ROUTE_TYPES = new Set([11, 12, 14, 16, 17, 21, 22]);
const badgeClassName =
  'inline-flex min-w-0 items-center gap-1 whitespace-nowrap text-xs font-medium';

type ArrivalHeroProps = {
  id: string;
  arrival: BusArrival;
};

type VehicleArrivalRowProps = {
  vehicle: ArrivalVehicle;
  label: string;
  supportsSeatInfo: boolean;
  isFirst?: boolean;
};

function getSeatLabel(seats: number | null | undefined): string {
  if (seats == null || !Number.isInteger(seats) || seats < 0) return '-';
  return seats === 0 ? '0석' : `${seats}석 남음`;
}

function VehicleArrivalRow({ vehicle, label, supportsSeatInfo, isFirst }: VehicleArrivalRowProps) {
  const { arrivalSeconds, remainingStops, remainingSeats } = vehicle;
  const arrivalTime = arrivalSeconds == null ? '-' : formatArrivalTime(arrivalSeconds);
  const isImminent = isFirst && arrivalSeconds != null && isArrivalImminent(arrivalSeconds);
  const crowdedness = getCrowdedness(vehicle.crowdedCode);
  const isLowFloor = vehicle.isLowFloor === true;
  const stopsLabel =
    remainingStops != null && remainingStops >= 0 ? `${remainingStops}정거장 전` : '-';

  return (
    <li className="col-span-full grid grid-cols-subgrid items-center rounded-lg bg-muted px-2 py-2 text-xs">
      <div className="flex items-center gap-1.5 whitespace-nowrap font-medium text-foreground">
        <BusIcon className="size-4 shrink-0 text-primary" />
        <span className="sr-only @min-[18rem]:not-sr-only">{label} ·</span>{' '}
        <span className={`font-semibold tabular-nums ${isImminent ? 'text-arrival-imminent' : ''}`}>
          {arrivalTime}
        </span>
      </div>{' '}
      <span className="whitespace-nowrap text-muted-foreground tabular-nums">{stopsLabel}</span>{' '}
      <div className="flex min-w-0 items-center justify-end gap-1.5">
        {isLowFloor && (
          <span className={`${badgeClassName} shrink-0 text-primary`} title="저상버스">
            <Accessibility aria-hidden="true" className="size-3 shrink-0" />
            저상
          </span>
        )}{' '}
        {crowdedness && (
          <span className={`${badgeClassName} text-muted-foreground`} title={crowdedness.label}>
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: crowdedness.dotColor }}
            />
            <span className="truncate">{crowdedness.label}</span>
          </span>
        )}
        {!isLowFloor && !crowdedness && <span className="text-muted-foreground">-</span>}
      </div>{' '}
      {supportsSeatInfo && (
        <span
          className={`justify-self-end whitespace-nowrap font-semibold tabular-nums ${remainingSeats === 0 ? 'text-danger' : 'text-foreground'}`}
        >
          {getSeatLabel(remainingSeats)}
        </span>
      )}
    </li>
  );
}

export function ArrivalHero({ id, arrival }: ArrivalHeroProps) {
  const supportsSeatInfo = SEAT_DATA_ROUTE_TYPES.has(arrival.routeTypeCode);
  const first = supportsSeatInfo || arrival.first?.arrivalSeconds != null ? arrival.first : null;
  const second = supportsSeatInfo || arrival.second?.arrivalSeconds != null ? arrival.second : null;

  if (!first && !second) {
    return (
      <p id={id} className="mt-1 truncate text-xs text-muted-foreground">
        {getNoArrivalLabel(arrival.status)}
      </p>
    );
  }

  return (
    <ul
      id={id}
      className={`@container mt-2 grid gap-1.5 ${
        supportsSeatInfo
          ? 'grid-cols-[max-content_max-content_minmax(0,1fr)_max-content]'
          : 'grid-cols-[max-content_max-content_minmax(0,1fr)]'
      }`}
    >
      {first && (
        <VehicleArrivalRow
          vehicle={first}
          label="첫 차량"
          supportsSeatInfo={supportsSeatInfo}
          isFirst
        />
      )}
      {second && (
        <VehicleArrivalRow vehicle={second} label="다음 차량" supportsSeatInfo={supportsSeatInfo} />
      )}
    </ul>
  );
}
