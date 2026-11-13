import { SearchIcon } from "@/src/components/common/icons";

type DataSourcesToolbarProps = {
  search: string;
  onSearchChange: (value: string) => void;
};

export default function DataSourcesToolbar({
  search,
  onSearchChange,
}: DataSourcesToolbarProps) {
  return (
    <div className="ui-sources-toolbar">
      <div className="min-w-0 flex-1">
        <label className="ui-field-label" htmlFor="source-search">
          Tìm nguồn dữ liệu
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
          <input
            className="ui-form-control pl-11"
            id="source-search"
            type="search"
            placeholder="Tìm theo tên nguồn…"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
