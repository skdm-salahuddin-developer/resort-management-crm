import React, { useState } from "react";
import { Button, DatePicker, InputNumber, Tag } from "antd";
import { FaPlus } from "react-icons/fa";
import dayjs from "dayjs";

function DateListPicker({
  label,
  hint,
  dates = [],
  tagColor = "blue",
  onChange,
}) {
  const [range, setRange] = useState(null);

  const addRangeDates = () => {
    if (!range || !range[0]) return;
    const start = range[0].startOf("day");
    const end = (range[1] || range[0]).startOf("day");
    const next = new Set(Array.isArray(dates) ? dates : []);
    let cur = start;
    let count = 0;
    while ((cur.isBefore(end, "day") || cur.isSame(end, "day")) && count < 60) {
      next.add(cur.format("YYYY-MM-DD"));
      cur = cur.add(1, "day");
      count += 1;
    }
    onChange?.(Array.from(next).sort());
    setRange(null);
  };

  const removeDate = (iso) => {
    onChange?.((dates || []).filter((d) => d !== iso));
  };

  return (
    <div>
      <div className="d-flex align-items-baseline justify-content-between gap-2 mb-1">
        <span style={{ fontSize: 11.5, fontWeight: 600, color: "#334155" }}>
          {label}
        </span>
        {hint && (
          <span style={{ fontSize: 10.5, color: "#64748b" }}>{hint}</span>
        )}
      </div>
      <div className="d-flex align-items-center gap-2">
        <DatePicker.RangePicker
          value={range}
          allowEmpty={[false, true]}
          format="DD MMM YYYY"
          onChange={(val) => setRange(val)}
          style={{ flex: 1 }}
          size="small"
        />
        <Button
          size="small"
          icon={<FaPlus size={9} />}
          disabled={!range || !range[0]}
          onClick={addRangeDates}
        >
          Add
        </Button>
      </div>
      {dates.length > 0 && (
        <div className="d-flex flex-wrap gap-1 mt-2">
          {dates.map((iso) => (
            <Tag
              key={iso}
              color={tagColor}
              closable
              onClose={(e) => {
                e.preventDefault();
                removeDate(iso);
              }}
              style={{ margin: 0, fontSize: 10.5 }}
            >
              {dayjs(iso).format("DD MMM YYYY")}
            </Tag>
          ))}
        </div>
      )}
    </div>
  );
}

export default function VillaPackageDatesEditor({
  weekendPrice,
  holidayPrice,
  holidayDates = [],
  blockedDates = [],
  onWeekendPriceChange,
  onHolidayPriceChange,
  onHolidayDatesChange,
  onBlockedDatesChange,
}) {
  return (
    <div>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#16284c", marginBottom: 10 }}>
        Weekend, Holiday &amp; Sold-Out Dates
      </div>

      <div className="row g-2 mb-3">
        <div className="col-6">
          <label
            style={{
              display: "block",
              fontSize: 11.5,
              fontWeight: 600,
              color: "#334155",
              marginBottom: 4,
            }}
          >
            Weekend Price (Fri–Sun)
          </label>
          <InputNumber
            min={0}
            prefix="₹"
            value={weekendPrice}
            onChange={(val) => onWeekendPriceChange?.(val ?? null)}
            placeholder="Same as base"
            style={{ width: "100%" }}
          />
        </div>
        <div className="col-6">
          <label
            style={{
              display: "block",
              fontSize: 11.5,
              fontWeight: 600,
              color: "#334155",
              marginBottom: 4,
            }}
          >
            Holiday / Peak Price
          </label>
          <InputNumber
            min={0}
            prefix="₹"
            value={holidayPrice}
            onChange={(val) => onHolidayPriceChange?.(val ?? null)}
            placeholder="Same as base"
            style={{ width: "100%" }}
          />
        </div>
      </div>

      <div className="d-flex flex-column gap-3">
        <DateListPicker
          label="Custom Holiday / Peak Dates"
          hint="Applies holiday rate"
          dates={holidayDates}
          tagColor="gold"
          onChange={onHolidayDatesChange}
        />

        <DateListPicker
          label="Sold-Out / Unavailable Dates"
          hint="Shown as Sold Out on website"
          dates={blockedDates}
          tagColor="red"
          onChange={onBlockedDatesChange}
        />
      </div>
    </div>
  );
}
