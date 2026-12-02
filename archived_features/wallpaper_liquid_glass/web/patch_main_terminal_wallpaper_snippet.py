# Archived from yhoanes/web/patch_main.py
def apply_terminal_wallpaper_patch(content):
    if 'data-agy-has-wallpaper' in content and 'allowTransparency:!0,theme:n' in content:
        return content
    old_rac = (
        'function rac(){var a=qac("--foreground","#333333"),b=qac("--background","#FFFFFE"),c=qac("--selection",qac("--editor-selection-background","#00000040"));return{foreground:a,background:b,cursor:a,cursorAccent:b,selectionBackground:c}}\n'
        'var sac={useTerminalTheme(){var [a,b]=(0,E.useState)(()=>rac());(0,E.useEffect)(()=>{var c=new MutationObserver(()=>{b(rac())});c.observe(document.documentElement,{attributes:!0,attributeFilter:["class","style"]});return()=>c.disconnect()},[]);return a},'
    )
    new_rac = (
        'function rac(){var a=qac("--foreground","#333333"),b=qac("--background","#FFFFFE"),c=qac("--selection",qac("--editor-selection-background","#00000040")),_wp=typeof document!=="undefined"&&document.documentElement?.getAttribute("data-agy-has-wallpaper")==="1",_dk=typeof document!=="undefined"&&document.documentElement?.classList?.contains("dark"),_bg=_wp?(_dk?"#12141a00":"#ffffff00"):b;return{foreground:a,background:_bg,cursor:a,cursorAccent:b,selectionBackground:c}}\n'
        'var sac={useTerminalTheme(){var [a,b]=(0,E.useState)(()=>rac());(0,E.useEffect)(()=>{var c=new MutationObserver(()=>{b(rac())});c.observe(document.documentElement,{attributes:!0,attributeFilter:["class","style","data-agy-has-wallpaper"]});return()=>c.disconnect()},[]);return a},'
    )
    if old_rac in content:
        content = must_replace(content, old_rac, new_rac, "rac_terminal_wallpaper_theme")
    old_term_ctor = 'R=new U({cursorBlink:!0,theme:n,fontSize:13,minimumContrastRatio:4.5,screenReaderMode:Pm})'
    new_term_ctor = 'R=new U({cursorBlink:!0,allowTransparency:!0,theme:n,fontSize:13,minimumContrastRatio:4.5,screenReaderMode:Pm})'
    if old_term_ctor in content:
        content = must_replace(content, old_term_ctor, new_term_ctor, "Y4c_terminal_allowTransparency")
    return content

