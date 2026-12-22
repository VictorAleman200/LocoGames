const splash=document.getElementById('splash'),menu=document.getElementById('menu');
let timer;function showMenu(){clearTimeout(timer);splash.hidden=true;menu.hidden=false;window.scrollTo(0,0)}
document.getElementById('skip').addEventListener('click',showMenu);timer=setTimeout(showMenu,2700);
