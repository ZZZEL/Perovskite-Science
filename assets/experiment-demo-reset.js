(function () {
  'use strict';
  // Only this product's storage is reset. Research conversations are independent.
  const version='20261204-device-demo-2', key='pvk.experiment.demo-version';
  const reset=localStorage.getItem(key)!==version;
  window.PVKExperimentDemo={version,key,reset};
  if(reset){
    for(const name of ['pvk.experiments.v1','pvk.experiment-platform.v1','pvk.experiment.device-preview.v1'])localStorage.removeItem(name);
    localStorage.setItem('pvk.experiment.raw-cleanup',version);
  }
  if(sessionStorage.getItem(key)!==version){
    sessionStorage.removeItem('pvk.experiment.create-draft.v1');
    sessionStorage.setItem(key,version);
  }
  if(localStorage.getItem('pvk.experiment.raw-cleanup')===version){
    const request=indexedDB.deleteDatabase('pvk-experiment-raw-v1');
    request.onsuccess=()=>localStorage.removeItem('pvk.experiment.raw-cleanup');
    // A second open tab may retain a connection. Retry on the next page load.
    request.onblocked=()=>console.warn('实验原始文件清理等待其他实验页面关闭。');
  }
})();
