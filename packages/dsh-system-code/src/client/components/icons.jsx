import * as React from 'react'

// The classic JSX transform references React.createElement directly.
const _jsx = React.createElement

function Svg({ size = 16, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function BrandIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3.5l-2 9" />
    </Svg>
  )
}

export function ExplorerIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M2 4.2c0-.44.36-.8.8-.8h3.1l1.2 1.3h6c.44 0 .8.36.8.8v6.3c0 .44-.36.8-.8.8H2.8a.8.8 0 0 1-.8-.8V4.2Z" />
    </Svg>
  )
}

export function SearchIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <circle cx="7" cy="7" r="4.3" />
      <path d="m10.2 10.2 3.3 3.3" />
    </Svg>
  )
}

export function SourceControlIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <circle cx="4.2" cy="3.6" r="1.6" />
      <circle cx="4.2" cy="12.4" r="1.6" />
      <circle cx="11.8" cy="5.2" r="1.6" />
      <path d="M4.2 5.2v5.6M11.8 6.8v1.5c0 1.6-1.3 2.9-2.9 2.9H4.2" />
    </Svg>
  )
}

export function SettingsIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M7.09 3.70 L7.11 1.66 L8.89 1.66 L8.91 3.70 L10.40 4.31 L11.85 2.89 L13.11 4.15 L11.69 5.60 L12.30 7.09 L14.34 7.11 L14.34 8.89 L12.30 8.91 L11.69 10.40 L13.11 11.85 L11.85 13.11 L10.40 11.69 L8.91 12.30 L8.89 14.34 L7.11 14.34 L7.09 12.30 L5.60 11.69 L4.15 13.11 L2.89 11.85 L4.31 10.40 L3.70 8.91 L1.66 8.89 L1.66 7.11 L3.70 7.09 L4.31 5.60 L2.89 4.15 L4.15 2.89 L5.60 4.31 Z" />
      <circle cx="8" cy="8" r="2" />
    </Svg>
  )
}

export function RefreshIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M13 6.4A5.2 5.2 0 1 0 13.3 9" />
      <path d="M13 3.2v3.4H9.6" />
    </Svg>
  )
}

export function CloseIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="m3.5 3.5 9 9M12.5 3.5l-9 9" />
    </Svg>
  )
}

export function PopOutIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M9.5 2.5h4v4M13.5 2.5 7.8 8.2" />
      <path d="M12 9v3.2a1.3 1.3 0 0 1-1.3 1.3H3.3A1.3 1.3 0 0 1 2 12.2V4.8a1.3 1.3 0 0 1 1.3-1.3H6.5" />
    </Svg>
  )
}

export function MaximizeIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M6 2.5H2.5V6M10 2.5h3.5V6M13.5 10v3.5H10M2.5 10v3.5H6" />
    </Svg>
  )
}

export function RestoreIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M6 2.5V6H2.5M10 2.5V6h3.5M13.5 10H10v3.5M2.5 10H6v3.5" />
    </Svg>
  )
}

export function MinimizeIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M3 12.5h10" />
    </Svg>
  )
}

export function BottomPanelIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <path d="M2 9.5h12" />
    </Svg>
  )
}

export function CodeFileIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M4 2h5l3 3v9H4V2Z" />
      <path d="M9 2v3h3" />
      <path d="M6.3 8.2 5 9.5l1.3 1.3M9.7 8.2 11 9.5l-1.3 1.3" />
    </Svg>
  )
}

export function SidebarToggleIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <path d="M6.5 2.5v11" />
    </Svg>
  )
}

export function ChevronRightIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </Svg>
  )
}

export function ChevronDownIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="m3.5 6 4.5 4.5L12.5 6" />
    </Svg>
  )
}

export function FolderIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M2 4.2c0-.44.36-.8.8-.8h3.1l1.2 1.3h6c.44 0 .8.36.8.8v6.3c0 .44-.36.8-.8.8H2.8a.8.8 0 0 1-.8-.8V4.2Z" />
    </Svg>
  )
}

export function FolderOpenIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M2 4.2c0-.44.36-.8.8-.8h3.1l1.2 1.3h6c.44 0 .8.36.8.8v1.2" />
      <path d="M2 6.7h12.2l-1.4 5.6c-.1.4-.44.65-.85.65H2.8a.8.8 0 0 1-.8-.8V6.7Z" />
    </Svg>
  )
}

export function FileIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M4 2h5l3 3v9H4V2Z" />
      <path d="M9 2v3h3" />
    </Svg>
  )
}

export function PlusIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M8 3v10M3 8h10" />
    </Svg>
  )
}

export function UploadIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M8 10V2.5M5 5.5l3-3 3 3M3 10.5v2.3h10v-2.3" />
    </Svg>
  )
}

export function DownloadIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M8 2.5V10M5 7l3 3 3-3M3 10.5v2.3h10v-2.3" />
    </Svg>
  )
}

export function TrashIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M3 4.5h10M6 4.5V3h4v1.5M4.3 4.5l.6 9h6.2l.6-9M6.7 7v4M9.3 7v4" />
    </Svg>
  )
}

export function EditIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="m10.8 2.8 2.4 2.4-7.4 7.4-3 .6.6-3 7.4-7.4Z" />
    </Svg>
  )
}

export function GitBranchIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <circle cx="4.2" cy="3.4" r="1.5" />
      <circle cx="4.2" cy="12.6" r="1.5" />
      <circle cx="11.8" cy="5.2" r="1.5" />
      <path d="M4.2 4.9v6.2M11.8 6.7v1.1c0 1.6-1.3 2.9-2.9 2.9H4.2" />
    </Svg>
  )
}

export function CopyIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1" />
      <path d="M10.8 5.2V3.5c0-.55-.45-1-1-1H3.5c-.55 0-1 .45-1 1v6.3c0 .55.45 1 1 1h1.7" />
    </Svg>
  )
}

export function CheckIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="m3 8.3 3.1 3.1L13 4.5" />
    </Svg>
  )
}

export function WarningIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M8 2.2 14.2 13H1.8L8 2.2Z" />
      <path d="M8 6.2v3.4M8 11.2v.2" />
    </Svg>
  )
}

export function ErrorIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <circle cx="8" cy="8" r="5.7" />
      <path d="M8 4.7v3.8M8 11v.2" />
    </Svg>
  )
}

export function InfoIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <circle cx="8" cy="8" r="5.7" />
      <path d="M8 7.1v3.7M8 4.8v.2" />
    </Svg>
  )
}

export function TerminalIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="2" y="2.8" width="12" height="10.4" rx="1.4" />
      <path d="m4.5 6 2 2-2 2M8.3 10h3" />
    </Svg>
  )
}

export function SplitRightIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="2" y="2.5" width="12" height="11" rx="1.3" />
      <path d="M8 2.5v11" />
    </Svg>
  )
}

export function SplitDownIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="2" y="2.5" width="12" height="11" rx="1.3" />
      <path d="M2 8h12" />
    </Svg>
  )
}

export function ArrowLeftIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M13 8H3M6.5 4.5 3 8l3.5 3.5" />
    </Svg>
  )
}

export function ArrowRightIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M3 8h10M9.5 4.5 13 8l-3.5 3.5" />
    </Svg>
  )
}

export function SaveIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M3 2.5h8L13.5 5v8.5h-11v-11Z" />
      <path d="M5.2 2.5v3.6h5V2.5M5.2 13.5V9.3h5.6v4.2" />
    </Svg>
  )
}

export function PreviewIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M1.6 8s2.4-4 6.4-4 6.4 4 6.4 4-2.4 4-6.4 4S1.6 8 1.6 8Z" />
      <circle cx="8" cy="8" r="1.9" />
    </Svg>
  )
}
