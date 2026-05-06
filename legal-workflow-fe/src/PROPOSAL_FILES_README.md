# .proposal.* files

These files are TrangCTH's alternative implementations of components 
that already exist on main. They are saved here for manager review.

| Active (main) | Proposal (TrangCTH) |
|---------------|---------------------|
| services/api.ts | services/api.proposal.ts |
| pages/DashboardPage.tsx | pages/DashboardPage.proposal.tsx |
| pages/CreateTaskPage.tsx | pages/CreateTaskPage.proposal.tsx |
| pages/MyTasksPage.tsx | pages/MyTasksPage.proposal.tsx |

These files are excluded from build (see tsconfig exclude).
To adopt a proposal: rename `*.proposal.tsx` → `*.tsx` (overwrite main).
To reject a proposal: delete the .proposal file.
