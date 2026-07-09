import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * SourcePopover — displays the origin, version, and date of the emission factor
 * used for a calculated number. Every calc-derived value should have one of these.
 */
export default function SourcePopover({ factor, testId = "source-popover" }) {
  if (!factor) return null;
  return (
    <Popover>
      <PopoverTrigger
        aria-label="View source"
        data-testid={`${testId}-trigger`}
        className="inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground hover:text-foreground transition-colors"
      >
        <Info className="h-3.5 w-3.5" />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="w-80 border border-border bg-popover text-popover-foreground p-4 shadow-xl"
        data-testid={`${testId}-content`}
      >
        <div className="space-y-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Emission factor</div>
            <div className="text-sm font-medium mt-0.5">{factor.sub_type}</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <div className="text-muted-foreground">Value</div>
              <div className="tabnum mt-0.5">{factor.co2e_factor} kg / {factor.unit}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Version</div>
              <div className="mt-0.5">{factor.version_year}</div>
            </div>
          </div>
          <div className="text-xs">
            <div className="text-muted-foreground">Source</div>
            <div className="mt-0.5 leading-snug">{factor.source}</div>
          </div>
          {factor.is_proxy_data && (
            <Badge variant="outline" className="text-[10px] font-normal border-zinc-700 bg-zinc-800 text-zinc-300">
              International proxy data
            </Badge>
          )}
          <div className="text-[10px] text-muted-foreground pt-1 border-t border-border">
            Every calculation here is traceable back to a published source.
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
