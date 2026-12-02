import {defineConfig,loadEnv} from 'vite';
// Vite's built-in JSX transform: no @vitejs/plugin-react dependency is needed.
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'BN_');
 const target=process.env.BN_API_TARGET||env.BN_API_TARGET||'http://127.0.0.1:4000';
 const host=process.env.BN_DEV_HOST||env.BN_DEV_HOST||'127.0.0.1';
 const proxy={'/api':{target,changeOrigin:true},'/uploads':{target,changeOrigin:true}};
 return {esbuild:{jsx:'automatic'},server:{host,port:5174,strictPort:true,proxy},preview:{host,port:5174,strictPort:true,proxy},build:{target:'es2022',sourcemap:false}};
});
