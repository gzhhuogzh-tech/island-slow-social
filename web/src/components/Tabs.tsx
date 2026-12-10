// 模块：组件 · 分段选择（Tabs）
// 职责：内页的分段切换（我的故事/木匣/拾贝、三幕/漂流瓶等），玻璃胶囊 + 键盘可达

interface TabItem<T extends string> {
  value: T
  label: string
  count?: number
}

interface TabsProps<T extends string> {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel?: string
}

export function Tabs<T extends string>({ items, value, onChange, ariaLabel }: TabsProps<T>) {
  return (
    <div className="tabs" role="tablist" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={value === item.value}
          className={`tabs__tab ${value === item.value ? 'is-active' : ''}`}
          onClick={() => onChange(item.value)}
        >
          {item.label}
          {typeof item.count === 'number' ? <span className="tabs__count mono">{item.count}</span> : null}
        </button>
      ))}
    </div>
  )
}
