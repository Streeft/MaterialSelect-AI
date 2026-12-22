/**
 * The public surface of the design system.
 *
 * Screens import from `@/components/ui`, never from individual files, so
 * a primitive can be split or renamed without touching call sites — and
 * so a reviewer can see at a glance whether a new screen used the system or
 * hand-wrote its own controls again.
 */

export { Alert, type AlertTone } from "./Alert";
export { Badge, ClassBadge, type BadgeTone } from "./Badge";
export { DemoDataBadge } from "./DemoDataBadge";
export { Bar } from "./Bar";
export { ROW_CHUNK, ShowMoreRows, useRowChunks } from "./ShowMoreRows";
export { Breadcrumb, type Crumb } from "./Breadcrumb";
export {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  ButtonLink,
  IconButton,
  ToggleChip,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "./Button";
export { ChatLog, ChatMessage } from "./ChatLog";
export { CitationChip } from "./CitationChip";
export { Combobox, type ComboboxOption } from "./Combobox";
export {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  PanelShell,
  Section,
  StepCard,
  type CardProps,
} from "./Card";
export {
  DataQualityBadge,
  DataQualityLegend,
  MissingValue,
  type QualityState,
} from "./DataQualityBadge";
export { DensityToggle } from "./DensityToggle";
export { InlineTable, type InlineColumn } from "./InlineTable";
export { Dialog } from "./Dialog";
export { ConfirmDialog } from "./ConfirmDialog";
export {
  ChartSkeleton,
  EmptyState,
  ErrorState,
  ListSkeleton,
  LoadingState,
  SheetSkeleton,
  Skeleton,
  Spinner,
  TableSkeleton,
  type EmptyTemplate,
} from "./Feedback";
export {
  Checkbox,
  Field,
  Fieldset,
  Input,
  NumberInput,
  RadioGroup,
  RadioOption,
  Select,
  SelectOption,
  Textarea,
  CONTROL,
  useWiring,
} from "./Field";
export { FileDrop, UploadList, type UploadItem } from "./FileDrop";
export { GuidedBlock, type GuidedBlockState } from "./GuidedBlock";
export { MenuButton, MenuItem } from "./Menu";
export { SortMenu } from "./SortMenu";
export { CopyLinkItem } from "./CopyLinkItem";
export { StatTile, type StatTileTone } from "./StatTile";
export { RemovableChip } from "./RemovableChip";
export { InfoTip } from "./InfoTip";
export { PageHeader } from "./PageHeader";
export { Pagination } from "./Pagination";
export { PanelHeader } from "./PanelHeader";
export { RadioCard } from "./RadioCard";
export { RichText } from "./RichText";
export { Disclosure, Popover } from "./Popover";
export {
  ProvenanceDetails,
  ProvenancePopover,
  provenanceOfCell,
  provenanceOfProcessAttribute,
  provenanceOfProperty,
  qualityState,
  type Provenance,
} from "./ProvenancePopover";
export { Stepper, type Step, type StepStatus } from "./Stepper";
export {
  TBody,
  THead,
  Table,
  TableCaption,
  TableScroll,
  Td,
  Th,
  DetailRow,
  DetailTh,
  RowHeader,
  SortTh,
  Tr,
} from "./Table";
export { Tabs, type TabItem } from "./Tabs";
export { SlidingIndicator, useSlidingIndicator } from "./SlidingIndicator";
export { ThemeToggle, useResolvedTheme } from "./ThemeToggle";
export { ToolTile, type ToolTone } from "./ToolTile";
export { SplitButton } from "./SplitButton";
export { LoadingIndicator } from "./LoadingIndicator";
export { FabMenu, type FabMenuAction } from "./FabMenu";
// D-206: the F1 pieces.
export { Block, reorder, useReorder } from "./Block";
export { FilterBar, type FilterField, type FilterOption } from "./FilterBar";
export { PropertyList, type PropertyItem } from "./PropertyList";
export { PageDoc } from "./PageDoc";
export { SidePeek } from "./SidePeek";
export { Workbench } from "./Workbench";
export { SavedViewsBar, VIEW_KIND_LABEL, type ListViewKind } from "./SavedViewsBar";
export { EditableText } from "./EditableText";
