try{var p=location.pathname.replace(/\/+$/,'').split('/').pop();if(JSON.parse(localStorage.getItem('evym-keys')||'{}')[p])document.documentElement.classList.add('evym-try')}catch(e){}
