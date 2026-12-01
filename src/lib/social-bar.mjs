/** The owner must complete the ad-provider and child-audience review before
 * enabling the optional production integration. No ad-enabled previews. */
export const SOCIAL_BAR_URL='https://bauval.org/14/aa794104620efa1d402f5206e0ab3ac7';
export function socialBarEligible(branch,path,approved){
 return branch==='main'&&approved==='true'&&(path==='/'||path==='/worksheets/');
}
