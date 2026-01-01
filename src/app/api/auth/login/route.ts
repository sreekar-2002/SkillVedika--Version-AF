// import { NextRequest, NextResponse } from "next/server";

// const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// export async function POST(req: NextRequest) {
//   try {
//     const body = await req.json();

//     /**
//      * 1️⃣ Get CSRF cookie from Laravel
//      */
//     const csrfRes = await fetch(`${API_URL}/sanctum/csrf-cookie`, {
//       method: "GET",
//       credentials: "include",
//     });

//     const csrfCookies = csrfRes.headers.getSetCookie();

//     /**
//      * 2️⃣ Extract XSRF-TOKEN value
//      */
//     const xsrfCookie = csrfCookies.find((c) =>
//       c.startsWith("XSRF-TOKEN=")
//     );

//     if (!xsrfCookie) {
//       throw new Error("XSRF-TOKEN cookie not found");
//     }

//     const xsrfToken = decodeURIComponent(
//       xsrfCookie.split("XSRF-TOKEN=")[1].split(";")[0]
//     );

//     /**
//      * 3️⃣ Call Laravel login WITH CSRF HEADER
//      */
//     const loginRes = await fetch(`${API_URL}/api/admin/login`, {
//       method: "POST",
//       credentials: "include",
//       headers: {
//         "Content-Type": "application/json",
//         Accept: "application/json",
//         Cookie: csrfCookies.join("; "),
//         "X-XSRF-TOKEN": xsrfToken, // 🔥 THIS FIXES 419
//       },
//       body: JSON.stringify(body),
//     });

//     const data = await loginRes.json();
//     console.log("data12345 : ",data);
//     // Check if login was successful
//     if (loginRes.status !== 200) {
//       return NextResponse.json(data, {
//         status: loginRes.status,
//       });
//     }

//     /**
//      * 4️⃣ Forward cookies to browser
//      * IMPORTANT: Cookies from Laravel need to work for browser requests
//      */
//     const response = NextResponse.json(data, {
//       status: 200, // Always return 200 if we got here
//     });

//     // Helper function to fix cookie attributes for browser compatibility
//     const fixCookieForBrowser = (cookieString: string): string => {
//       // Parse the cookie string
//       const parts = cookieString.split(';').map(p => p.trim());
//       const [nameValue] = parts;
//       const attributes = parts.slice(1);

//       const fixedAttributes: string[] = [];
      
//       for (const attr of attributes) {
//         const lower = attr.toLowerCase();
        
//         // Remove domain attribute - browser will use default (current domain)
//         // This is critical for localhost cross-origin cookies
//         if (lower.startsWith('domain=')) {
//           continue; // Skip domain attribute
//         }
        
//         // For SameSite, ensure it's compatible with localhost
//         if (lower.startsWith('samesite=')) {
//           // If SameSite=None, we need Secure=true (but localhost doesn't use HTTPS)
//           // So we change None to Lax for localhost compatibility
//           if (lower.includes('samesite=none')) {
//             fixedAttributes.push('SameSite=Lax');
//           } else {
//             fixedAttributes.push(attr); // Keep Lax or Strict as-is
//           }
//           continue;
//         }
        
//         // Keep all other attributes (Path, HttpOnly, Secure, Max-Age, Expires)
//         fixedAttributes.push(attr);
//       }

//       // Reconstruct cookie string without domain
//       return [nameValue, ...fixedAttributes].join('; ');
//     };

//     // Forward session cookies from login response
//     const loginCookies = loginRes.headers.getSetCookie();
//     if (loginCookies && loginCookies.length > 0) {
//       console.log("[Login API] Forwarding", loginCookies.length, "login cookies");
//       for (const cookie of loginCookies) {
//         const fixedCookie = fixCookieForBrowser(cookie);
//         response.headers.append("Set-Cookie", fixedCookie);
//         if (process.env.NODE_ENV === "development") {
//           console.log("[Login API] Cookie:", fixedCookie.substring(0, 150));
//         }
//       }
//     } else {
//       console.warn("[Login API] ⚠️  No login cookies to forward!");
//     }

//     // Also forward CSRF cookies
//     if (csrfCookies && csrfCookies.length > 0) {
//       console.log("[Login API] Forwarding", csrfCookies.length, "CSRF cookies");
//       for (const cookie of csrfCookies) {
//         const fixedCookie = fixCookieForBrowser(cookie);
//         response.headers.append("Set-Cookie", fixedCookie);
//       }
//     }

//     console.log("[Login API] ✅ Login successful, cookies forwarded");
//     return response;
//   } catch (error) {
//     console.error("LOGIN ERROR:", error);

//     return NextResponse.json(
//       { message: "Login failed" },
//       { status: 500 }
//     );
//   }
// }

