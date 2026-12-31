import 'react';
declare module 'react' {
  // Lets style={{ '--n': 1 }} set CSS variables.
  interface CSSProperties { [key: `--${string}`]: string | number | undefined }
}
