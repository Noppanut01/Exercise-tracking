# AppShell

The frame around every screen except the workout session: a bottom tab bar on phones, a top nav from 768px up.

## Use
- Four destinations, always in this order: **Home, Exercises, Sets, History**. Icons `home`, `other`, `sets`, `calendar` from the Icons group.
- Mark the current one with `aria-current="page"`; it takes `primary` text and a `primary-soft` pill behind the icon.
- Tab bar height is `tabbar-height` plus the device safe-area inset (`padding-bottom: env(safe-area-inset-bottom)`).
- Hide the shell entirely during a workout session; the session is full-screen.

## Consumer provides
The current route, and the page content between the app bar and the tab bar. Each screen supplies its own app bar title (`title` style, 22/32).

## Don't
- Don't add a fifth tab or a floating action button. The primary action lives on the screen (Today card, list header).
- Don't use the top nav and the tab bar at the same time.
