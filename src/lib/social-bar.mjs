/** Production enables the optional adult-consent entry point without any
 * custom Cloudflare environment variable. Never enable preview or tool pages.
 * Change the source switch to false to disable in a subsequent deployment. */
export const SOCIAL_BAR_ENABLED=true;
export const SOCIAL_BAR_URL='https://bauval.org/14/aa794104620efa1d402f5206e0ab3ac7';
export function socialBarEligible(branch,path){
 return SOCIAL_BAR_ENABLED&&branch==='main'&&(path==='/'||path==='/worksheets/');
}
