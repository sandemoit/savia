import { cn } from '@/lib/utils';

function Table({ className, ...props }) {
  return (
    <div className="w-full overflow-auto">
      <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
    </div>
  );
}

function TableHeader({ className, ...props }) {
  return <thead className={cn('[&_tr]:border-b [&_tr]:border-border', className)} {...props} />;
}

function TableBody({ className, ...props }) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

function TableRow({ className, ...props }) {
  return <tr className={cn('border-b border-border transition hover:bg-muted/30', className)} {...props} />;
}

function TableHead({ className, ...props }) {
  return <th className={cn('h-11 px-3 text-left align-middle font-medium text-muted-foreground', className)} {...props} />;
}

function TableCell({ className, ...props }) {
  return <td className={cn('p-3 align-middle', className)} {...props} />;
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
