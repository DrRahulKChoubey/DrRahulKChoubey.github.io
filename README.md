# Website of Dr. Rahul Kumar Choubey

A plain HTML, CSS and JavaScript site. No build step is needed: open index.html in a browser to see it.

## Files
- index.html: the page
- css/style.css: colours, fonts and layout
- js/main.js: the interactive parts (dark mode, publication search, gallery viewer, extruder drawing)
- js/config.js: settings you can edit, including the visitor country map
- img/full and img/thumb: photos in two sizes

## Put it online with GitHub Pages (free)
1. Sign in to github.com and create a new public repository named DrRahulKChoubey.github.io
2. Upload everything inside this folder (not the folder itself) and commit.
3. Open Settings, then Pages, and set the source to the main branch, root folder.
4. After a minute the site is at https://drrahulkchoubey.github.io/

## Put it online with Netlify (free)
1. Sign in at app.netlify.com.
2. Open Sites, then drag this whole folder onto the "Deploy manually" area.
3. Netlify gives the site an address like something.netlify.app, which you can rename in Site settings.

## Visitor country map
Create a free counter at flagcounter.com (choose Flag Map), copy the two addresses from the code it gives you, and paste them into js/config.js as flagCounterImg and flagCounterLink. The section appears once flagCounterImg is filled in.
