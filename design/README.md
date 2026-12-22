# Colony designs

Design source files for Colony, exported from the design canvases.

| Folder | What it holds | Live canvas |
| --- | --- | --- |
| `website/` | Website design: landing page (`LodgeScene.dc.html`) with tablet and phone previews (`Tablet.dc.html`, `Phone.dc.html`), plus "Coming soon" Tools and Docs pages (`Tools*.dc.html`, `Docs*.dc.html`). `canvas.json` lists the canvas pages and boards. | [Colony website](https://claude.ai/artifact/PTcX6P3aUk1eY6QbNPtPTf) |
| `login-signup/` | Log in and sign up screens, Pond scene style: desktop (`PondScene.dc.html`, `PondSceneSignup.dc.html`) and phone (`PondScenePhone*.dc.html`). `canvas.json` lists the boards. | [Colony login and signup](https://claude.ai/artifact/HJxHaqEma127tuySfmJ8Qq) |
| `forgot-password/` | Forgot password flow, Open water style: request, link sent, new password, done and error steps in one clickable board (`OpenWater.dc.html`), with tablet, phone and dark previews (`OpenWater*.dc.html`), plus the reset email (`ResetEmail*.dc.html`). `canvas.json` lists the pages and boards. | [Colony forgot password](https://claude.ai/artifact/79xNgm26BitQkxuDo4CKNd) |
| `dashboard/` | Account dashboard, side menu layout: overview, tools, profile, security and data in one clickable board (`SideMenu.dc.html`), with dark, phone and new account previews (`SideMenuDark.dc.html`, `SideMenuPhone.dc.html`, `SideMenuNew.dc.html`). `canvas.json` lists the boards. | [Colony account dashboard](https://claude.ai/artifact/UyoWdVvbyJrH8jkrrHBVwQ) |
| `logos/` | Colony logo SVGs: icon and lockup in light and dark, plus the mark on its own. | |

The `.dc.html` files are design canvas boards; the smaller ones (tablet, phone, signup, dark) import the main board for their page.
