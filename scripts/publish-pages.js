import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function git(cwd, args, allowed = [0]) {
  const result = spawnSync('git', args, {cwd, encoding:'utf8', stdio:['ignore','pipe','inherit']})
  if(result.error)throw result.error
  if(!allowed.includes(result.status))throw Error('Git command failed: '+args[0])
  return {text:result.stdout.trim(),status:result.status}
}
const source=git('.', ['rev-parse','--show-toplevel']).text
const sha=git(source,['rev-parse','HEAD']).text
const origin=git(source,['remote','get-url','origin']).text
const staging=mkdtempSync(join(tmpdir(),'chronoatlas-pages-'))
try {
  git(staging,['init','-q','-b','gh-pages'])
  git(staging,['remote','add','origin',origin])
  const existing=git(staging,['ls-remote','--exit-code','--heads','origin','refs/heads/gh-pages'],[0,2])
  if(existing.status===0) {
    git(staging,['fetch','-q','--depth=1','origin','refs/heads/gh-pages'])
    git(staging,['update-ref','refs/heads/gh-pages','FETCH_HEAD'])
  }
  cpSync(join(source,'dist'),staging,{recursive:true})
  writeFileSync(join(staging,'.nojekyll'),'')
  writeFileSync(join(staging,'version.json'),JSON.stringify({sourceCommit:sha})+'\n')
  git(staging,['add','--all'])
  if(git(staging,['diff','--cached','--quiet'],[0,1]).status===1) {
    git(staging,['commit','-q','-m','Publish ChronoAtlas '+sha.slice(0,12)])
    git(staging,['push','origin','gh-pages'])
  }
  console.log('Published source '+sha+' to gh-pages')
} finally {rmSync(staging,{recursive:true,force:true})}
