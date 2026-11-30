import type { NextConfig } from "next";

/**
 * Apply defensive headers without adding a CSP that would break the approved
 * inline theme/bootstrap scripts. The magic-link page must not expose its
 * single-use URL through navigation Referer headers or shared caches.
 */
const nextConfig: NextConfig = {
 reactStrictMode: false,
 async headers(){
  return [
   {source:"/:path*",headers:[
    {key:"X-Content-Type-Options",value:"nosniff"},
    {key:"X-Frame-Options",value:"DENY"},
    {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
    {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}
   ]},
   {source:"/account/:path*",headers:[
    {key:"Cache-Control",value:"private, no-store, max-age=0"},
    {key:"Referrer-Policy",value:"no-referrer"},
    {key:"X-Robots-Tag",value:"noindex, nofollow"}
   ]},
   {source:"/account",headers:[
    {key:"Cache-Control",value:"private, no-store, max-age=0"},
    {key:"Referrer-Policy",value:"no-referrer"},
    {key:"X-Robots-Tag",value:"noindex, nofollow"}
   ]}
  ];
 }
};
export default nextConfig;
