import React from 'react';
import Select from 'react-select';
import { RotateCcw } from 'lucide-react';

function FilterSelect({
  label,
  value,
  options = [],
  onChange,
  isMulti = false
}) {
  const formattedOptions = options.map(
    (option) => ({
      value: option,
      label: option
    })
  );

  return (
    <div>
      <label className="dashboard-label text-xs font-medium">
        {label}
      </label>

      <Select
  isMulti={isMulti}
  value={
    isMulti
      ? formattedOptions.filter((item) =>
          value.includes(item.value)
        )
      : formattedOptions.find(
          (item) => item.value === value
        )
  }
  options={formattedOptions}
  onChange={(selected) =>
    onChange(
      isMulti
        ? selected?.map((s) => s.value) || []
        : selected?.value || ''
    )
  }
  closeMenuOnSelect={!isMulti}
  hideSelectedOptions={false}
  isSearchable
  placeholder={`Select ${label}`}
  className="text-sm"
/>
    </div>
  );
}

function FilterBar({
  filters,
  options,
  onChange,
  onReset
}) {
  const withAll = (items = []) => [
    'All',
    ...items
  ];

  return (
    <section className="rounded-md border border-slate-200 bg-panel px-3 py-2 shadow-dashboard">

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]">

        <FilterSelect
            label="Year"
            value={filters.year}
            options={[
              'All',
              '2025',
              '2026'
            ]}
            isMulti
            onChange={(value) =>
              onChange('year', value)
            }
          />

       <FilterSelect
  label="Month"
  value={filters.month}
  options={withAll(options.months)}
  isMulti
  onChange={(value) =>
    onChange('month', value)
  }
/>

        <FilterSelect
          label="Group Name"
          value={filters.groupName}
          options={withAll(
            options.groupNames
          )}
          isMulti
          onChange={(value) =>
            onChange('groupName', value)
          }
        />

        <FilterSelect
          label="Disposition"
          value={filters.disposition}
          options={withAll(
            options.dispositions
          )}
          isMulti
          onChange={(value) =>
            onChange('disposition', value)
          }
        />

        <FilterSelect
          label="Sub-Disposition"
          value={filters.subDisposition}
          options={withAll(
            options.subDispositions
          )}
          isMulti
          onChange={(value) =>
            onChange(
              'subDisposition',
              value
            )
          }
        />

        <div className="flex items-end">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 xl:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>
    </section>
  );
}

export default FilterBar;