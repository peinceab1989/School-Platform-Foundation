# RESA public website content manager — administrator guide

## Where to open it

1. Sign in to the RESA School Portal with an active school administrator account.
2. Open **Publication Centre**.
3. Select **Website & public content** → **Open website manager**.
4. The direct route is `/website-manager` on the canonical portal: https://school-platform-foundation.pages.dev/website-manager

Website publishing is restricted to active RESA administrators. An administrator who also has a teacher role remains eligible. Public visitors and ordinary staff cannot open the manager or write website records.

## What administrators can publish

| Content type | Purpose | Public presentation |
| --- | --- | --- |
| News | School news, achievements and updates | Homepage content card and full detail page |
| Announcement | Public notices and important updates | Homepage content card and full detail page |
| Event | Upcoming or past school events | Homepage content card and full detail page |
| Admissions | Public admissions notices | Homepage content card and full detail page |
| Gallery | Approved school photos and video highlights | Homepage card and Activities & Gallery page |
| Managed page | School information and standalone pages | Existing page override or a new public page |

## Safe publishing workflow

1. Select **New content**, choose the content type and enter a clear title.
2. Review the generated slug. Keep it unique and use lowercase words separated by hyphens.
3. Add a short summary and the main public text. The editor treats the main text as plain text; do not paste HTML, scripts or private records.
4. Add an optional featured image or video. Check the preview shown below the editor.
5. Save as a draft first. Drafts are not visible to public visitors.
6. When the content has been approved for public release, use **Publish / Schedule**. You may set a future publication time and an optional expiry time.
7. Use the content library to edit, unpublish, or restore an earlier revision. Unpublishing hides the item but does not delete it.

## No-code visual page sections

The Website Manager includes a visual section builder for **Managed page** records. It is designed for administrators who want to assemble a page without HTML, CSS or JavaScript.

1. Open **Visual Design Studio** and enable **Master Visual Builder** and **Website Builder**. Save the controls.
2. Return to **Website & Page Builder** in the administrator navigation and create or edit a **Managed page**.
3. Choose one of the starting layouts: RESA Welcome, About the School, Admissions Information or Blank Page.
4. Add Hero, Text, Image or Call-to-Action sections. Edit each section's heading, text, image URL and accessibility description, and button label/link where applicable.
5. Use the up/down controls to change section order. Duplicate a section to reuse its layout or remove it from the draft.
6. Review the live page preview, save as a draft, and publish only after checking the public result.

The builder accepts plain text and HTTPS images / HTTPS or internal RESA links only. It does not execute pasted HTML or scripts. A page can contain up to 40 sections. If no visual sections are saved, the existing title, summary and plain-text body presentation remains in use.

To build the public homepage, create a **Managed page** with the slug `home`, choose the RESA Welcome template or build your own sections, then publish it. A published `home` page with visual sections replaces the standard homepage. Unpublishing the page restores the standard RESA homepage; the previous homepage is not deleted.

Disabling the master visual builder or Website Builder prevents further visual section changes at the database level. Already-published pages remain visible. Traditional CMS text editing remains available, and no page content is deleted by switching the builder off.

## RESA AI Beaut and picture sliders

The Website Manager includes **RESA AI Beaut**, a guided design companion for administrators.

- It can prepare no-code Welcome, About and Admissions page drafts from short instructions.
- It can insert a picture-slider section when the instruction asks for a slider, slideshow or rotating gallery.
- The companion can answer general school and portal questions through the existing RESA assistant endpoint.
- Generated layouts are drafts only. Administrators must review wording, upload approved school photographs, save, preview and publish separately.
- The built-in page templates do not require a paid AI provider. Advanced conversational AI replies depend on the existing proprietor/system-controlled external AI provider configuration and may incur provider charges. Keep that provider disabled if the school requires a strictly zero-cost setup.

### Picture slider

1. Enable Master Visual Builder and Website Builder.
2. Open Website Manager and edit a Managed page.
3. In the visual page builder, add **Picture slider**.
4. Upload 2–8 approved school images or enter HTTPS image URLs. Add useful alt text and short captions.
5. Preview the page. The slider changes pictures in one fixed display area, supports previous/next controls and position dots, and pauses while a visitor hovers or focuses it.
6. Save as a draft first. Publish only after reviewing the public page.

The slider is responsive, uses lazy loading for inactive images and respects the visitor's reduced-motion preference. Use compressed images for faster mobile loading. Do not upload student photographs without the school's required consent.

### Modern visual effects

The visual experience adds restrained depth, soft 3D hover treatment and subtle entrance motion. Effects are decorative and must not be used to hide essential information or controls. Reduced-motion preferences disable the motion effects.

## Portal dashboard layout

The **Portal Layout Studio** is available from the administrator navigation. It lets an authorised administrator show or hide administrator dashboard shortcuts and reorder shortcuts within their existing groups. Hidden shortcuts remain available from the normal portal navigation. It does not disable modules, alter user permissions or delete school data.

To edit this layout, enable **Master Visual Builder** and **Portal Builder** in Visual Design Studio, then open **Portal Layout Studio** and save the arrangement. Disabling Portal Builder prevents further layout changes while preserving the saved dashboard arrangement.

## Managed pages and page slugs

Choose **Managed page** to replace an existing static school page or add a new page. These exact slugs override the corresponding existing public pages only after the CMS record is published:

- `home`
- `about`
- `academics`
- `admissions`
- `contact`
- `activities-gallery`
- `innovation-technology`
- `practical-skills`
- `wisdom-inspiration`

A different slug creates a new page at `/pages/<slug>`. Published news, announcements, events, admissions notices and gallery items have full detail pages at `/updates/<slug>`.

The existing static school page remains the fallback if there is no active published managed-page record or the public CMS endpoint is unavailable. Do not publish a replacement until its content has been checked.

## Media limits and privacy

- Images: JPG/JPEG, PNG, WebP or GIF; maximum 8 MB per file.
- Uploaded video: MP4 or WebM; maximum 8 MB per file.
- Video links: HTTPS YouTube, Vimeo or direct MP4/WebM links.
- Uploaded media is stored in the public RESA website media bucket. Anyone who visits the public website may view published media.
- Upload only school-approved media. Do not upload student records, identity documents, medical information, private contact details, confidential staff files or private School Drive documents.
- Obtain the necessary parent/guardian or staff permissions before publishing identifiable photographs or recordings of people.

## Search appearance

Managed content can include an optional SEO title and SEO description. Leave these blank to use the page title and summary. Keep titles accurate and descriptions concise; do not stuff keywords or include private information.

## Current publishing state

The CMS has been deployed with the additive database changes, public published-only read endpoint, role-scoped editing permissions, revision history, image/video media support and managed-page routes. Existing static pages remain available. No content is auto-created or auto-published: administrators must add and approve the school's actual news, events, photographs, videos and page copy before those items appear publicly.
