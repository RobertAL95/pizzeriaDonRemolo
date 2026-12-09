import http from 'k6/http';
import {check,sleep} from 'k6';
export const options={stages:[{duration:'15s',target:10},{duration:'30s',target:10},{duration:'15s',target:25},{duration:'30s',target:25},{duration:'15s',target:50},{duration:'30s',target:50},{duration:'15s',target:100},{duration:'30s',target:100},{duration:'15s',target:0}],summaryTrendStats:['avg','med','p(95)','p(99)','max'],thresholds:{http_req_failed:['rate<0.01'],http_req_duration:['p(95)<200','p(99)<500'],checks:['rate>0.99']}};
export default function(){const r=http.get('http://api:4000/api/v1/inventory/catalog',{timeout:'5s'});check(r,{'catalog 200':r=>r.status===200,'catalog valid':r=>{try{return Array.isArray(r.json().products);}catch{return false;}}});sleep(0.2);}
