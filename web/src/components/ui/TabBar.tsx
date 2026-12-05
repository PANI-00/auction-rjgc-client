export interface TabItem {
  key: string;
  label: string;
}

export interface TabBarProps {
  tabs: readonly TabItem[];
  active: string;
  onChange: (key: string) => void;
  ariaLabel: string;
}

/** 交易页/用户中心 tab；激活项由外部 activeTab 单一驱动。 */
export function TabBar({ tabs, active, onChange, ariaLabel }: TabBarProps) {
  return (
    <div className="tab-bar" role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`tab-item${selected ? ' is-active' : ''}`}
            onClick={() => onChange(tab.key)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
