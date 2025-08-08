import { useLocation } from "react-router-dom";

export function PlaceholderPage() {
  const location = useLocation();
  
  // Extract the page name from the path
  const pageName = location.pathname.split('/').filter(Boolean)[0] || 'Unknown';
  const formattedPageName = pageName.charAt(0).toUpperCase() + pageName.slice(1);
  
  return (
    <>
      <h2 className="text-3xl font-bold mb-6">{formattedPageName} Page</h2>
      <div className="bg-card rounded-lg shadow p-6">
        <p className="text-muted-foreground mb-4">
          This is a placeholder for the {formattedPageName} page.
        </p>
        <p>
          Current path: <code className="bg-muted px-1 py-0.5 rounded">{location.pathname}</code>
        </p>
      </div>
    </>
  );
} 