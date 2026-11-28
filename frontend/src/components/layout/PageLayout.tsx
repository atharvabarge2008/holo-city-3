import { ReactNode } from 'react';

interface PageLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
  fullWidth?: boolean;
}

export default function PageLayout({ title, subtitle, children, actions, fullWidth }: PageLayoutProps) {
  return (
    <div className={`min-h-screen pt-14 ${fullWidth ? '' : ''}`}>
      {/* Page header */}
      <div className="border-b border-white/5 bg-graphite-900/80 backdrop-blur-sm">
        <div className={`mx-auto px-4 sm:px-6 py-4 ${fullWidth ? 'max-w-full' : 'max-w-screen-xl'}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold text-white">{title}</h1>
              {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className={`mx-auto px-4 sm:px-6 py-6 ${fullWidth ? 'max-w-full' : 'max-w-screen-xl'}`}>
        {children}
      </div>
    </div>
  );
}
