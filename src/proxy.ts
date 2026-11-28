import {NextRequest, NextResponse} from "next/server";
import {SESSION_COOKIE} from "@/lib/session-cookie";

export function proxy(request: NextRequest) {
    const token = request.cookies.get(SESSION_COOKIE)?.value

    const {pathname} = request.nextUrl;

    const isAuthRoute = pathname.startsWith('/login');
    const isProtectedRoute = pathname.startsWith('/dashboard');

    if (isAuthRoute && token) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    if (isProtectedRoute && !token) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('callbackUrl', pathname);

        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}
