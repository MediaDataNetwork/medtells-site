from make import *
speech('promo_voice','Join Jennifer, Ethan, and Sarah for A Place for Every Family, a twenty four minute Autism Support Television special. Watch on Med Tells, Channel Three. To learn about the pooled family sponsorship fund, visit Med Tells dot com and choose Donate to Support Autism.')
ff('-ss','3.2','-i','ASTV_S01E03_REVIEW.mp4','-t','9.8','-vf','fps=10','-c:v','libx264','-preset','ultrafast','-c:a','aac','pr1.mp4')
length=dur('promo_voice.wav');ff('-i','promo_voice.wav','-af',f'atempo={length/19},adelay=300,apad','-t','20.2','promo_final.wav')
# Show the actual fund URL in the promotional closing.
drawclip('pr2.mp4',('Channel 3  /  Family support special','A place for every family','Watch on Channel 3.\nmedtells.com/autism-family-support/'),'promo_final.wav',20.2,10)
Path('prlist.txt').write_text("file 'pr1.mp4'\nduration 9.8\nfile 'pr2.mp4'\n")
vtt([(0,4.6,'Jennifer and Ethan enjoy building model railways together.'),(4.85,9.75,'Their family also encounters barriers that require planning and help.'),(10.1,17.9,'Join Jennifer, Ethan, and Sarah for A Place for Every Family, a 24-minute Autism Support Television special.'),(18,21.2,'Watch on MEDTells, Channel 3.'),(21.3,29.7,'To learn about the pooled family sponsorship fund, visit medtells.com and choose Donate to Support Autism.')],'promo.vtt')
ff('-f','concat','-safe','0','-i','prlist.txt','-i','promo.vtt','-map','0:v','-map','0:a','-map','1','-c:v','copy','-c:a','aac','-c:s','mov_text','-metadata:s:s:0','language=eng','-t','30','-movflags','+faststart','exports/Autism_Family_Support_Promo.mp4')
