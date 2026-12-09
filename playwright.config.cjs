const {defineConfig,devices}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests/e2e',timeout:120000,expect:{timeout:15000},workers:1,fullyParallel:false,
 reporter:[['list'],['html',{open:'never'}],['json',{outputFile:'test-results/results.json'}]],
 use:{baseURL:'http://localhost:3100',trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}],
 webServer:{command:'npm run dev -- --port 3100',url:'http://localhost:3100',reuseExistingServer:false,timeout:120000,env:{NEXT_PUBLIC_API_URL:'http://127.0.0.1:49199/api/v1',NEXT_PUBLIC_WS_URL:'ws://127.0.0.1:49199/ws',NEXT_PUBLIC_WHATSAPP_NUMBER:'12025550128'}}
});
