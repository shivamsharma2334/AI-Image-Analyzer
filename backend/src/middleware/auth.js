import jwt from "jsonwebtoken";
export function requireAdmin(req,res,next){
  const bearer=req.headers.authorization?.replace(/^Bearer\s+/i,"");
  const raw=req.headers.cookie?.split(";").map(x=>x.trim()).find(x=>x.startsWith("visionlab_admin="));
  const cookieToken=raw?decodeURIComponent(raw.slice("visionlab_admin=".length)):"";
  const token=bearer||cookieToken;
  if(!token)return res.status(401).json({message:"Admin authentication required"});
  try{req.admin=jwt.verify(token,process.env.JWT_SECRET);next()}catch{res.status(401).json({message:"Invalid or expired admin session"})}
}
