import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import Analysis from "../models/Analysis.js";
import { requireAdmin } from "../middleware/auth.js";
import { getApiConfig, setApiConfig } from "../services/settings.js";

const router = Router();
const cookieOptions = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000, path: "/" };

router.post("/login", async (req,res,next)=>{
  try {
    const {email,password}=req.body||{};
    const admin=await Admin.findOne({email:String(email||"").toLowerCase().trim()});
    if(!admin || !(await bcrypt.compare(String(password||""),admin.passwordHash))) return res.status(401).json({message:"Invalid email or password"});
    const token=jwt.sign({sub:String(admin._id),email:admin.email},process.env.JWT_SECRET,{expiresIn:"8h"});
    res.cookie("visionlab_admin",token,cookieOptions).json({admin:{email:admin.email}});
  } catch(e){next(e)}
});
router.post("/logout",(req,res)=>{res.clearCookie("visionlab_admin",{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV === "production",path:"/"});res.json({ok:true})});
router.use(requireAdmin);
router.get("/me",(req,res)=>res.json({email:req.admin.email}));
router.get("/stats",async(req,res,next)=>{try{res.json({analyses:await Analysis.countDocuments(),latest:await Analysis.find().sort({createdAt:-1}).limit(10).select("createdAt modelsUsed tags combinedSummary selectedTypes imageMimeType")})}catch(e){next(e)}});
router.get("/settings",async(req,res,next)=>{try{const c=await getApiConfig();res.json({groq:{enabled:c.enabled,configured:Boolean(c.apiKey),model:process.env.GROQ_VISION_MODEL||"qwen/qwen3.6-27b"}})}catch(e){next(e)}});
router.put("/settings/groq",async(req,res,next)=>{try{const {enabled,apiKey}=req.body||{};res.json(await setApiConfig({enabled,apiKey}))}catch(e){next(e)}});
router.get("/analyses",async(req,res,next)=>{try{const limit=Math.min(Number(req.query.limit)||100,200);const rows=await Analysis.find().sort({createdAt:-1}).limit(limit);res.json(rows.map(x=>({...x.toObject(),id:String(x._id),imageUrl:`data:${x.imageMimeType};base64,${x.imageDataBase64}`})))}catch(e){next(e)}});
router.get("/analyses/:id",async(req,res,next)=>{try{const x=await Analysis.findById(req.params.id);if(!x)return res.status(404).json({message:"Analysis not found"});res.json({...x.toObject(),id:String(x._id),imageUrl:`data:${x.imageMimeType};base64,${x.imageDataBase64}`})}catch(e){next(e)}});
router.delete("/analyses/:id",async(req,res,next)=>{try{const r=await Analysis.findByIdAndDelete(req.params.id);if(!r)return res.status(404).json({message:"Analysis not found"});res.json({ok:true})}catch(e){next(e)}});
router.delete("/analyses",async(req,res,next)=>{try{const r=await Analysis.deleteMany({});res.json({deleted:r.deletedCount})}catch(e){next(e)}});
export default router;
