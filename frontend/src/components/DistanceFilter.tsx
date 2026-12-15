import { MapPinned } from "lucide-react";
import { CityPicker } from "@/components/CityPicker";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const RADIUS_OPTIONS = [10, 25, 50, 100, 250, 500];

export function DistanceFilter({
  active,
  cityId,
  radiusKm,
  onToggle,
  onCityChange,
  onRadiusChange,
}: {
  active: boolean;
  cityId: string | undefined;
  radiusKm: number;
  onToggle: (active: boolean) => void;
  onCityChange: (cityId: string) => void;
  onRadiusChange: (radiusKm: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-ink-800/60 p-3">
      <Button
        type="button"
        size="sm"
        variant={active ? "default" : "outline"}
        onClick={() => onToggle(!active)}
      >
        <MapPinned className="h-4 w-4" />
        Cerca de mí
      </Button>
      {active && (
        <>
          <div className="w-64">
            <CityPicker value={cityId} onChange={onCityChange} />
          </div>
          <Select
            className="w-32"
            value={radiusKm}
            onChange={(e) => onRadiusChange(Number(e.target.value))}
          >
            {RADIUS_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r} km
              </option>
            ))}
          </Select>
        </>
      )}
    </div>
  );
}
