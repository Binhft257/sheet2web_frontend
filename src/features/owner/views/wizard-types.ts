import type { DataSource } from "@/src/types/data-source";
import type {
  ThemePreset,
  ViewAccessMode,
  ViewSelectionType,
} from "@/src/types/view";

export type WizardStep = 1 | 2 | 3;

export type CreateViewWizardProps = {
  initialStep?: WizardStep;
  initialViewId?: string | null;
  returnTo?: string | null;
  initialCompleted?: boolean;
};

export type ViewPublication = {
  viewId: string;
  slug: string;
  name: string;
  url: string;
  accessMode: ViewAccessMode;
};

export type SourceSummary = Pick<
  DataSource,
  | "id"
  | "title"
  | "sourceType"
  | "sourceStatus"
  | "spreadsheetId"
  | "googleConnectionId"
  | "sheetCount"
  | "lastSyncedStructureAt"
  | "lastError"
  | "createdAt"
  | "updatedAt"
>;

export type ViewDraftFormValues = {
  name: string;
  sourceSheetId: string;
  selectionType: ViewSelectionType;
  rangeA1Notation: string;
  useFirstRowAsHeader: boolean;
  themePreset: ThemePreset;
};

export type ViewDraftFormErrors = Partial<
  Record<keyof ViewDraftFormValues, string>
>;
