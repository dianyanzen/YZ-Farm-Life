import type { Metadata } from 'next';
import './globals.css';
import './tokens.css';
import './components.css';
import './farm-template.css';
import './brand-overrides.css';
export const metadata:Metadata={title:'YZ Farm Life',description:'Pulang ke Bandung. Rawat kebun di tepi sungai dan kenali tetanggamu.',applicationName:'YZ Farm Life',manifest:'/manifest.webmanifest',icons:{icon:[{url:'/brand/yz-favicon-32.png',type:'image/png',sizes:'32x32'},{url:'/icon.svg',type:'image/svg+xml',sizes:'any'}],shortcut:'/brand/yz-favicon-32.png',apple:[{url:'/apple-icon.png',type:'image/png',sizes:'192x192'}]}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>}
