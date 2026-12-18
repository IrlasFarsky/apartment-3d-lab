# Run in singer-04b with the local HABS originals. No image transformations.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force work | Out-Null
foreach($i in 1..6){
 $file=Get-Item "../references/singer-house-1869/originals/*0000${i}a.tif"
 $im=[Drawing.Bitmap]::new($file.FullName)
 try{
  if($im.PixelFormat -ne 'Format1bppIndexed' -or $im.Palette.Entries[0].R -ne 0){throw 'Unexpected encoding'}
  $r=[Drawing.Rectangle]::new(0,0,$im.Width,$im.Height)
  $data=$im.LockBits($r,1,$im.PixelFormat)
  $buf=[byte[]]::new($data.Stride*$im.Height)
  [Runtime.InteropServices.Marshal]::Copy($data.Scan0,$buf,0,$buf.Length)
  [IO.File]::WriteAllBytes("$pwd/work/$i.raw",$buf)
  $im.UnlockBits($data)
 } finally {$im.Dispose()}
}