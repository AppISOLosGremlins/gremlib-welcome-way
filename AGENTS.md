<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the introductory experience at the index route, account access on /auth, and member options under the authenticated layout with /inicio as the post-login destination.
- Define welcome styles and button variants through the global semantic design system to keep the mobile introduction visually consistent.
- Anchor the member mascot inside the bottom navigation and align its grip proportionally to the image height so it stays attached across screen sizes and safe-area changes.
- Use one root-mounted auth provider and identity-change subscription for account state; profile access uses the generated browser client and owner-only row policies.
- Keep recovery at the public /reset-password route and require a recovery link before password updates to avoid accidental signed-in password changes.
- Store roles separately from profiles and verify administrative access through authenticated server functions using owner-readable roles; clients cannot grant roles.
- Keep catalog, reviews and restock destinations in empty states until inventory and review workflows are explicitly requested; do not fabricate books or successful stock operations.
- Keep catalog search and applied filters in validated route search parameters; use the shared catalog matcher for title, author, ISBN and attribute filtering without seeding inventory.
- Mount accessibility settings once at the root, persist them locally after hydration, and apply semantic palette and rem-based text changes document-wide so routes and portal controls share the same preferences; touch reading must never speak input values.
- Gizmo quota counters reference public profiles and are accessed only through the authenticated atomic quota function; this prevents direct counter manipulation and avoids managed-auth foreign keys.
