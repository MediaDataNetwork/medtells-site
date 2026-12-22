// Each skill receives a model, two independent checks and a transfer task.
const strands=[
'count next compare join take shapes count more join take ten pattern',
'teen compare within part tens ones missing groups ten halves clock length',
'bundle groups hundreds compare3 add subtract missing2 even coin elapsed array perimeter',
'array share table equal halves3 fraction per3 area elapsed length mass multi',
'large round partial divide factor equal fracadd decimal tile fence angle symmetry',
'compare5 frac5 fracmul divide5 place5 product volume metric coord average cutout percent',
'ratio rate percent negative abs fraction6 coord6 average range fill box6 simple',
'signed7 signed rate7 percent7 discount simple distribute triangle circle chance avg7 scale',
'power root scientific slope line both system right vol8 function avg8 pair8',
'poly expand slope9 line9 intercept sys9 exp9 prod9 quad fun9 seq stats9',
'polygon exterior leg similar trapezoid sector cyl distance midpoint trig geoChance combo10',
'quad11 vertex radical rational growth decay log shift seq11 series combo11 conditional',
'model12 grow12 decay12 log12 comp inverse seq12 series12 expected change derivative integral'
].map(x=>x.split(' '));
const round=n=>Math.round(n*1000)/1000;
function problem(id,n,g){
 const a=2+n%7,b=2+Math.floor(n/3)%6,c=1+n%4,d=a+b,x=10*a+b,y=10*b+c,m=1+n%5;
 const r=(name,q,v,rule,alt=Number(v)+1)=>[name,q,String(v),String(alt),rule];
 switch(id){
 case 'count':return r('Count a set','Count the marks. '+('● '.repeat(a)).trim(),a,'Touch each mark once. The last number tells how many.');
 case 'next':return r('One more','Which number comes after '+(g?x:a)+'?',(g?x:a)+1,'Take one step forward on a number line.',g?x:a);
 case 'compare':return r('Compare numbers','Which is greater, '+(g?x:a)+' or '+(g?x+c:a+c)+'?',g?x+c:a+c,'The larger number is farther right on a number line.',g?x:a);
 case 'join':return r('Put groups together',m+(m===1?' bird lands. ':' birds land. ')+c+(c===1?' more arrives. How many now?':' more arrive. How many now?'),m+c,'Start at '+m+' and count on '+c+' more.');
 case 'take':return r('Take away',a+' beads are here. Remove '+Math.min(a,m)+'. How many stay?',a-Math.min(a,m),'Cross off one bead for each bead removed.');
 case 'shapes':return r('Name shapes','Which shape has '+(n%2?3:4)+' straight sides?',n%2?'Triangle':'Square','A triangle has three sides. A square has four.',n%2?'Square':'Triangle');
 case 'more':return r('Compare groups','How many more is '+(a+c)+' than '+a+'?',c,'Match equal pairs, then count the leftovers.',a+c);
 case 'ten':if(g===1)return r('Bridge through ten',a+' + 9 = ?',a+9,'Move one from the first group to make ten. Add the rest.',a+10);
 return r('Make ten',(g?'A box holds 10. You put in '+a+'. How many more fit?':a+' plus what makes 10?'),10-a,'Fill a row of ten boxes. Count the empty ones.');
 case 'pattern':return r('Repeating patterns',n%2?'Next shape? ● ▲ ● ▲ ● …':'Next shape? ▲ ● ▲ ● ▲ …',n%2?'▲':'●','Repeat the two shapes in the same order.',n%2?'●':'▲');
 case 'tens':return r('Groups of ten','How many full tens are in '+x+'?',a,'The digit one place left of the ones counts tens.',b===a?0:b);
 case 'ones':return r('Ones place','How many ones remain after grouping '+x+' into tens?',b,'Read the last digit.');
 case 'hundreds':return r('Hundreds place','Value of the first digit in '+(100*a+y)+'?',100*a,'Each hundred equals ten tens.',10*a);
 case 'missing':return r('Missing addend','What goes in the box? '+a+' + □ = '+d,b,'Subtract the known part from the total.');
 case 'halves':return r('Equal halves','Share '+(2*a)+' items equally between two people. How many each?',a,'Pair the items. Give one from each pair to each person.');
 case 'clock':return r('Read time','It is '+a+':00. What time is it '+(n%2?30:60)+' minutes later?',n%2?a+':30':(a+1)+':00','Thirty minutes is half an hour. Sixty is one hour.',n%2?(a+1)+':00':a+':30');
 case 'length':if(g===3)return r('Mixed units',a+' m '+b+' cm minus '+c+' cm. Length in cm?',100*a+b-c,'Convert meters to centimeters before subtracting.',100*a+b+c);
 return r('Measure length','A line starts at '+b+' cm and ends at '+d+' cm. How long in cm?',a,'Subtract the starting mark from the ending mark.',d);
 case 'add':return r('Add two-digit numbers',x+' + '+y+' = ?',x+y,'Add ones, regroup tens, then add the tens.',x+y-10);
 case 'subtract':return r('Two-digit differences',x+' − '+(a+2)+' = ?',x-a-2,'Subtract in parts. Check by adding back the second number.',x-a+8);
 case 'even':return r('Odd or even','Can '+x+' objects be paired with none left?',x%2?'No':'Yes','Even numbers end in 0, 2, 4, 6 or 8.',x%2?'Yes':'No');
 case 'coin':return r('Counting coins',a+' dimes and '+b+' nickels. Total cents?',10*a+5*b,'Each dime adds ten cents and each nickel adds five.',10*a+b);
 case 'array':if(g===3)return r('Extended arrays',a+' rows of '+b+' tiles. Add one more full row. Total?',(a+1)*b,'Multiply the new number of rows by the number in each row.',a*b);
 return r('Rows and columns',a+' equal rows of '+b+'. How many items?',a*b,'Add '+b+' once for each of the '+a+' rows.',a*b+b);
 case 'perimeter':return r('Perimeter','Distance around a '+a+' by '+b+' rectangle in units?',2*d,'Add two lengths and two widths.',d);
 case 'share':return r('Equal groups','Share '+a*b+' cards equally among '+a+' players. Cards per player?',b,'Divide the total by the number of players.');
 case 'table':return r('Multiplication facts',a+' × '+(b+2)+' = ?',a*(b+2),'Use '+a+' × '+b+' and add two more groups of '+a+'.',a*(b+1));
 case 'equal':if(g===4)return r('Equivalent fractions',m+'/'+(m+2)+' = □/'+(3*m+6)+'. Find □.',3*m,'Find the factor relating the denominators. Scale the numerator by the same factor.',2*m);
 return r('Equivalent fractions',m+'/'+(m+2)+' = □/'+(2*m+4)+'. Find □.',2*m,'Double both numbers to keep the same value.');
 case 'fraction':return r('Fractions of groups','What is '+c+'/'+(c+1)+' of '+a*(c+1)+'?',a*c,'Divide by '+(c+1)+', then multiply by '+c+'.');
 case 'area':return r('Rectangle area','Square units in a '+a+' by '+d+' rectangle?',a*d,'Count rows times columns.',a*d+a);
 case 'mass':return r('Kilograms and grams',a+' kg equals how many grams?',a*1000,'A kilogram is 1,000 grams.',100*a);
 case 'round':return r('Round to tens','Round '+(100*c+x)+' to the nearest ten.',Math.round((100*c+x)/10)*10,'A ones digit of five or more rounds up.',100*c+10*a+(b<5?10:0));
 case 'divide':return r('Long division',(x*a)+' ÷ '+a+' = ?',x,'Find the tens first. Multiply your result by the divisor to check.');
 case 'factor':return r('Test a factor','Which number divides '+(2*a)+' exactly?',a,'A factor divides the number with zero remainder.',2*a+1);
 case 'fracadd':return r('Adding fractions',a+'/'+(d+1)+' + '+b+'/'+(d+1)+' = ?',d+'/'+(d+1),'Keep the denominator and add the numerators.',d+'/'+(2*d+2));
 case 'decimal':return r('Decimal place value','In '+a+'.'+b+c+', how many hundredths does the last digit represent?',c,'The second place to the right of the point counts hundredths.',10*c);
 case 'angle':return r('A straight angle','Angles on a straight line are '+x+'° and what other measure in degrees?',180-x,'A straight angle totals 180 degrees.',90-x);
 case 'symmetry':return r('Reflection symmetry','Lines of symmetry of '+(n%2?'a square':'a non-square rectangle')+'?',n%2?4:2,'Both have two center lines. Only the square also has diagonal symmetry.',n%2?2:4);
 case 'fracmul':return r('Fraction products','What is '+m+'/6 × 3/5 before simplifying?',3*m+'/30','Multiply numerators and multiply denominators.',3*m+'/11');
 case 'product':return r('Decimal products',a+'.5 × '+b+' = ?',round((a+.5)*b),'Multiply the whole part and half separately, then add.',a*b);
 case 'volume':return r('Box volume','Cubic units in a box measuring '+a+' by '+b+' by '+c+'?',a*b*c,'Multiply length by width by height.',a*b*c+a*b);
 case 'metric':return r('Metric conversion',a+'.'+b+' meters equals how many centimeters?',100*a+10*b,'Multiply meters by 100.',10*a+b);
 case 'coord':return r('Coordinates','Start at ('+a+', '+b+'). Move '+c+(c===1?' unit':' units')+' right. New x coordinate?',a+c,'Horizontal movement changes the first coordinate.',a-c);
 case 'average':if(g===6)return r('Mean with an outlier','Mean of '+[x-b,x,x+b,x+4*c].join(', ')+'?',x+c,'The first three balance around the middle. Spread the extra amount over all four.',x);
 return r('Arithmetic mean','Mean of '+[x-b,x,x+b].join(', ')+'?',x,'Add the three values and divide by three. The endpoints balance.',x+b);
 case 'percent':if(g===6)return r('Find the whole',a*b+' is '+a*10+'% of what number?',10*b,'Divide the part by the decimal form of the percentage.',10*b+10);
 return r('Find a percent',a*10+'% of '+b*10+'?',a*b,'Write the percentage as a decimal, then multiply.',10*a*b);
 case 'ratio':return r('Part-to-part ratio','Red to blue is '+a+' to '+b+'. With '+a*3+' red, how many blue?',3*b,'Both parts of the ratio scale by three.');
 case 'rate':return r('Unit price',a+' items cost $'+x*a+'. Dollars per item?',x,'Divide total cost by item count.',x+a);
 case 'negative':return r('Integers','Start at −'+a+' and add '+b+'. Result?',b-a,'Move right from the negative starting value.',-d);
 case 'abs':return r('Absolute value','Distance from −'+x+' to zero?',x,'Distance is nonnegative.',-x);
 case 'range':return r('Range','Range of '+[b,d,d+c].join(', ')+'?',a+c,'Subtract the smallest value from the largest.',d+c);
 case 'simple':if(g===7)return r('Equations with grouping',a+'(x + '+b+') = '+a*(c+b)+'. Find x.',c,'Divide both sides before subtracting the constant.',c+b);
 return r('Solve for x',a+'x + '+b+' = '+(a*c+b)+'. Find x.',c,'Subtract '+b+' from both sides, then divide by '+a+'.');
 case 'signed':return r('Signed multiplication','(−'+a+') × (−'+b+') = ?',a*b,'Two negative factors have a positive product.',-a*b);
 case 'discount':return r('Sale prices','A $'+10*b+' item is '+10*a+'% off. Sale price in dollars?',b*(10-a),'Subtract the discount from the original price.',b*(10-a)+b);
 case 'distribute':return r('Distributive property','Constant term in '+a+'(x + '+b+')?',a*b,'Multiply each term inside the parentheses by the outside factor.',b);
 case 'triangle':return r('Triangle angles','Two angles are '+a*10+'° and '+b*10+'°. Third angle in degrees?',180-10*d,'Interior angles total 180 degrees.');
 case 'circle':return r('Circle area','Radius '+a+'. Area as a multiple of π?',a*a+'π','Use π times radius squared.',(a+1)*(a+1)+'π');
 case 'chance':return r('Simple probability',a+' blue and '+b+' red tokens. Chance of blue on one random draw?',a+'/'+d,'Compare favorable outcomes with all equally likely outcomes.',a+'/'+(d+1));
 case 'scale':return r('Scale drawings','One map cm equals '+b+' km. Distance in km for '+a+' cm?',a*b,'Multiply the map distance by the scale factor.');
 case 'power':return r('Powers',a+'³ = ?',a**3,'Multiply three copies of the base.',a*a);
 case 'root':return r('Square roots','Positive square root of '+x*x+'?',x,'Find the positive number whose square is the given value.');
 case 'scientific':return r('Scientific notation',a+' × 10^'+b+' = ?',a*10**b,'Shift the decimal point '+b+' positions right.',a*10**(b-1));
 case 'slope':return r('Slope','Slope from (1, '+b+') to (3, '+(b+2*a)+')?',a,'Divide the rise by the horizontal change of two.',a*2);
 case 'line':return r('Linear functions','For y = '+a+'x + '+b+', find y at x = '+c+'.',a*c+b,'Multiply the input by the slope and add the intercept.');
 case 'system':return r('Systems','x + y = '+d+' and x − y = '+(a-b)+'. Find x.',a,'Add the equations to eliminate y. Divide by two.');
 case 'right':return r('Pythagorean theorem','Right triangle with legs '+3*a+' and '+4*a+'. Hypotenuse?',5*a,'Square both legs, add and take the positive square root.',7*a);
 case 'function':return r('Function evaluation','f(x) = x² + '+b+'. Find f('+a+').',a*a+b,'Square the input before adding the constant.',(a+b)**2);
 case 'intercept':return r('Intercepts','Find the x-intercept of '+a+'x + '+b+'y = '+a*c+'.',c,'Set y to zero and solve for x.',-c);
 case 'quad':return r('Quadratic roots','Positive root of (x − '+a+')(x + '+b+') = 0?',a,'Set each factor to zero. Keep the positive solution.',-b);
 case 'seq':return r('Arithmetic sequences','First term '+a+', common difference '+b+'. Term '+(c+3)+'?',a+b*(c+2),'Add the difference once fewer times than the term number.',a+b*(c+3));
 case 'cyl':return r('Cylinder volume','Radius '+a+', height '+b+'. Volume as a multiple of π?',a*a*b+'π','Multiply circular base area by height.',a*b+'π');
 case 'distance':return r('Coordinate distance','Distance from (1, 1) to ('+(1+3*a)+', '+(1+4*a)+')?',5*a,'The changes in x and y form the legs of a right triangle.',7*a);
 case 'midpoint':return r('Midpoint','Midpoint x coordinate between ('+b+', 2) and ('+(b+2*a)+', 8)?',d,'Average the two x coordinates.',2*d);
 case 'trig':return r('Sine ratio','Opposite side '+3*a+', adjacent '+4*a+', hypotenuse '+5*a+'. Find sin θ.','3/5','Divide opposite by hypotenuse.','3/4');
 case 'combo':return r('Counting outcomes',a+' shirts, '+b+' hats. How many shirt and hat pairs?',a*b,'Each shirt can pair with any hat.',a*b+1);
 case 'vertex':return r('Vertex form','x coordinate of the vertex of y = (x − '+a+')² + '+b+'?',a,'The square reaches zero at x = '+a+'.',-a);
 case 'growth':return r('Compound growth','Start at '+100*b+'. Grow by '+10*a+'% twice. New total?',b*(10+a)**2,'Multiply twice by '+round(1+a/10)+'.',100*b+20*a*b);
 case 'decay':return r('Exponential decay','Start at '+100*b+'. Decrease by '+10*a+'% twice. Result?',b*(10-a)**2,'Multiply twice by '+round(1-a/10)+'.',b*(10-a)*10);
 case 'log':return r('Logarithms','Find log base '+a+' of '+a**(c+1)+'.',c+1,'Find the exponent needed to produce the argument.');
 case 'series':return r('Finite series','Sum the first '+a+' positive multiples of '+b+'.',b*a*(a+1)/2,'Multiply the number of terms by the average of the first and last terms.',a*b);
 case 'conditional':return r('Conditional probability','Of '+x+' people, '+d+' cycle and '+b+' of those wear blue. P(blue given cyclist)?',b+'/'+d,'Restrict the denominator to cyclists.',b+'/'+x);
 case 'comp':return r('Function composition','f(x) = '+a+'x and g(x) = x + '+b+'. Find f(g('+c+')).',a*(b+c),'Evaluate the inner function first.',a*c+b);
 case 'inverse':return r('Inverse functions','f(x) = '+a+'x + '+b+'. Find the input producing '+(a*c+b)+'.',c,'Undo addition before multiplication.');
 case 'expected':return r('Expected value','A fair coin pays '+2*a+' points for heads and '+2*(b+8)+' for tails. Expected points?',d+8,'Average the two equally likely outcomes.',2*(d+8));
 case 'change':return r('Average change','Average rate for x² on ['+a+', '+d+']?',a+d,'Divide the difference of squares by the interval width.',d*d-a*a);
 case 'derivative':return r('Power rule','Derivative of '+a+'x² at x = '+b+'?',2*a*b,'The derivative is '+2*a+'x. Substitute the input.',a*b);
 case 'integral':return r('Area under a line','Area under y = '+2*a+'x from 0 to '+b+'?',a*b*b,'The triangle has base '+b+' and height '+2*a*b+'. Use half the base times height.',2*a*b*b);
 case 'teen':return r('Teen numbers','One ten and '+a+' ones make what number?',10+a,'Start at ten and count the extra ones.',a);
 case 'groups':if(g===2)return r('Regroup hundreds',a+' hundreds, '+(10+b)+' tens and '+c+' ones. Total?',100*(a+1)+10*b+c,'Trade ten tens for another hundred before combining.',100*a+10*b+c);
 return r('Tens and ones','How many ones are in '+a+' tens and '+b+' ones altogether?',x,'Count ten for every bundle, then add the loose ones.',d);
 case 'within':return r('Crossing ten','9 + '+a+' = ?',9+a,'Move one to the nine. Add what is left to ten.',10+a);
 case 'part':return r('Missing part','There are '+(10+b)+' seats and '+a+' are taken. How many are free?',10+b-a,'Subtract the taken seats from all the seats.',10+b+a);
 case 'bundle':return r('Trading tens','Regroup '+a+' tens and '+(10+b)+' ones. How many tens now?',a+1,'Trade ten loose ones for one extra ten.',a);
 case 'compare3':return r('Compare hundreds','Compare '+(100*a+10*b+c)+' and '+(100*a+10*b)+'. Which is larger?',100*a+10*b+c,'The hundreds and tens match. Compare the ones.',100*a+10*b);
 case 'missing2':return r('Find a missing part',x+' + □ = '+(x+y)+'. Find the missing number.',y,'Subtract the known part, then check by adding.',y+10);
 case 'elapsed':if(g===3)return r('Elapsed time across hours','From '+a+':45 to '+(a+2)+':'+String(5*b).padStart(2,'0')+'. Minutes elapsed?',75+5*b,'Count to the next hour, add an hour and then the remaining minutes.',15+5*b);
 return r('Elapsed time','Start at '+a+':45. After '+(15+5*b)+' minutes, how many minutes past the next hour?',5*b,'Use 15 minutes to reach the hour. Count the remaining minutes.',15+5*b);
 case 'multi':return r('Two operations',a+' bags of '+b+' apples and '+c+' loose apples. How many apples?',a*b+c,'Multiply the equal groups before adding the loose apples.',a*(b+c));
 case 'halves3':return r('Unit fractions','A ribbon is '+(a*b)+' cm long. Cut it into '+a+' equal parts. Length of two parts in cm?',2*b,'Divide by the number of parts, then double one part.',b);
 case 'per3':return r('Missing side','A rectangle has perimeter '+(2*d)+' and width '+b+'. Find its length.',a,'Half the perimeter is length plus width.',2*d-b);
 case 'large':return r('Large numbers','A '+a+' in the ten-thousands place has what value?',a*10000,'Multiply the digit by ten thousand.',a*1000);
 case 'partial':return r('Partial products',x+' × '+b+' = ?',x*b,'Multiply the tens and ones separately, then combine.',x*b-b);
 case 'tile':return r('Missing dimension','A rectangle has area '+(a*d)+' and width '+a+'. Find its length.',d,'Divide area by the known side.',b);
 case 'fence':return r('Fencing with a gap','A '+a+' by '+d+' m garden has a '+c+' m gate. How many meters of fence cover the rest?',2*(a+d)-c,'Subtract the opening from the perimeter.',2*(a+d));
 case 'divide5':return r('Two-digit divisors',x*y+' ÷ '+y+' = ?',x,'Estimate with tens. Multiply the quotient by the divisor to check.',x+10);
 case 'frac5':return r('Unlike denominators','1/'+a+' + 1/'+(2*a)+' as a fraction before reducing?','3/'+(2*a),'Rewrite the first fraction with twice its denominator and twice its numerator.','2/'+(2*a));
 case 'place5':return r('Decimal rounding','Round '+a+'.'+b+'8 to tenths.',a+(b+1)/10,'Eight hundredths rounds the tenths digit up.',a+b/10);
 case 'compare5':return r('Compare decimals','Compare '+a+'.'+(b-1)+'9 with '+a+'.'+b+'1. Which is greater?',a+'.'+b+'1','Write both amounts to hundredths before comparing.',a+'.'+(b-1)+'9');
 case 'cutout':return r('Composite area','A '+d+' by '+d+' square has a '+a+' by '+b+' corner removed. Area left?',d*d-a*b,'Subtract the missing rectangle from the full square.',d*d);
 case 'fraction6':return r('Divide by a fraction','How many pieces of length 1/'+b+' fit in '+a+' whole units?',a*b,'Each unit holds as many pieces as the denominator.',a*b+b);
 case 'coord6':return r('Reflections','Reflect (−'+a+', '+b+') across the y-axis. New x coordinate?',a,'Change the sign of x only.',-a);
 case 'box6':return r('Fractional volume','Volume of a box with sides '+a+'.5, '+b+' and '+c+'?',(a+.5)*b*c,'Multiply all dimensions, including the half unit.',a*b*c);
 case 'fill':return r('Area between squares','A square of side '+d+' surrounds one of side '+a+'. Area between them?',d*d-a*a,'Subtract the inner area from the outer area.',b*b);
 case 'rate7':return r('Fractional rate','A cyclist travels '+a+' km in '+b+' tenths of an hour. Speed in km/h as an unreduced fraction?',(10*a)+'/'+b,'Divide the distance by the time in hours. Multiply both by ten.',a+'/'+(10*b));
 case 'signed7':return r('Signed differences','−'+a+' − (−'+b+') = ?',b-a,'Subtracting a negative means adding its opposite.',-d);
 case 'percent7':return r('Percent change','A price rises from $'+10*b+' to $'+(10*b+a*b)+'. Percent increase?',10*a,'Divide the change by the original price and multiply by 100.',100+10*a);
 case 'both':return r('Variables on both sides',d+'x + '+c+' = '+b+'x + '+(a*m+c)+'. Solve for x.',m,'Collect variable terms on the left and constants on the right. Divide by the remaining coefficient.',m+1);
 case 'avg7':return r('Missing data','Three values average '+x+'. Two are '+(x-a)+' and '+(x-b)+'. Find the third.',x+d,'Subtract the two known values from three times the mean.',x-d);
 case 'avg8':return r('Combined means','Two scores average '+x+'. Four others average '+(x+3*b)+'. Mean of all six?',x+2*b,'Add each group total and divide by six.',x+b);
 case 'vol8':return r('Cone volume','A cone has radius '+a+' and height '+3*b+'. Volume as a multiple of π?',a*a*b+'π','A cone holds one third of a cylinder with the same base and height.',3*a*a*b+'π');
 case 'pair8':return r('Independent events','Spin a fair '+a+'-sector wheel and roll a fair '+b+'-sided die. Chance of one specific pair?','1/'+(a*b),'Multiply the two independent probabilities.','1/'+(a*b+1));
 case 'poly':return r('Linear equations',a+'(x + '+b+') = '+(a+b)+'x − '+(b*c)+'. Solve for x.',a+c,'Expand, subtract the common x term, then isolate x.',a);
 case 'expand':return r('Polynomial products','Coefficient of x in (x + '+a+')(x − '+b+')?',a-b,'Combine the two middle terms.',-a*b);
 case 'slope9':return r('Parallel lines','A line parallel to y = '+a+'x passes through (2, '+(2*a+b)+'). Find its y-intercept.',b,'Keep the slope and substitute the given point.',2*a+b);
 case 'line9':return r('Build a linear model','A line passes through (1, '+d+') and (3, '+(3*a+b)+'). Find y at x = 5.',5*a+b,'Compute the slope from both points. Extend the same rise over the next two units.',4*a+b);
 case 'sys9':return r('Elimination','2x + y = '+(2*a+b)+' and x − y = '+(a-b)+'. Solve for y.',b,'Add to eliminate y. Divide by three, then substitute x.',b+1);
 case 'exp9':return r('Exponent laws','Find the exponent of x in (x^'+a+')^'+b+' ÷ x for x ≠ 0.',a*b-1,'Multiply the powers, then subtract one.',a*b);
 case 'prod9':return r('Factoring','If x² + '+d+'x + '+a*b+' = (x + '+a+')(x + k), find k.',b,'Match the linear coefficient to the sum of the two constants.',d);
 case 'fun9':return r('Quadratic evaluation','For f(x) = x² − '+a+'x + '+c+', find f(−'+b+').',b*b+a*b+c,'Square the negative input, then evaluate the signed product.',b*b-a*b+c);
 case 'stats9':return r('Residuals','A model predicts y = '+a+'x + '+b+'. At x = 2 the actual value is '+(2*a+b+c)+'. Residual?',c,'Subtract the predicted value from the observed value.',-c);
 case 'polygon':return r('Polygon angles','Sum of interior angles of a convex '+(a+3)+'-gon in degrees?',180*(a+1),'Draw diagonals from one vertex. Count the triangles and multiply by 180.',180*(a+2));
 case 'exterior':return r('Exterior angles','A triangle has exterior angle '+10*d+'° and one remote interior angle '+10*b+'°. Other remote angle in degrees?',10*a,'The two remote interior angles sum to the exterior angle.',180-10*a);
 case 'leg':return r('Missing leg','Right triangle with hypotenuse '+5*a+' and one leg '+3*a+'. Other leg?',4*a,'Subtract the square of the known leg from the squared hypotenuse, then take the positive root.',2*a);
 case 'similar':return r('Similarity','Similar triangles have side ratio 1 to '+a+'. The smaller area is '+b+'. Larger area?',a*a*b,'Area scales by the square of the side ratio.',a*b);
 case 'trapezoid':return r('Trapezoid area','Parallel bases '+a+' and '+d+', height '+2*c+'. Area?',(a+d)*c,'Multiply the mean of the parallel sides by the height.',(a+d)*2*c);
 case 'sector':return r('Circular sectors','A 90° sector has radius '+2*a+'. Area as a multiple of π?',a*a+'π','A right angle covers one quarter of the full circle.',4*a*a+'π');
 case 'geoChance':return r('Geometric probability','A point is uniform in a square of side '+d+'. Chance it lies in a corner square of side '+a+' before reducing?',a*a+'/'+(d*d),'Divide favorable area by total area.',a+'/'+d);
 case 'combo10':return r('Unordered pairs','How many distinct pairs of points can be chosen from '+d+' points?',d*(d-1)/2,'Count ordered choices then divide by two.',d*(d-1));
 case 'quad11':return r('Quadratic equations','Larger root of x² − '+(a+d)+'x + '+a*d+' = 0?',d,'Factor using numbers with the given sum and product. Select the greater value.',a);
 case 'radical':return r('Radical equations','Solve √(x + '+b+') = '+a+'.',a*a-b,'Square both sides, isolate x and verify by substitution.',a*a+b);
 case 'rational':return r('Rational equations','Solve '+a*b+'/(x − '+c+') = '+a+'.',b+c,'Exclude the zero denominator. Multiply through and isolate x.',b-c);
 case 'shift':return r('Function transformations','Given f(x) = x², find f('+a+' − '+b+') + '+c+'.',(a-b)**2+c,'Evaluate the shifted input before squaring.',a*a-b+c===((a-b)**2+c)?(a-b)**2+c+1:a*a-b+c);
 case 'seq11':return r('Geometric sequences','First term '+b+', ratio '+a+'. Fourth term?',b*a**3,'Apply the common ratio three times.',b*a**4);
 case 'combo11':return r('Combinations','How many committees of three from '+d+' people?',d*(d-1)*(d-2)/6,'Divide the ordered selections by the six orders for each trio.',d*(d-1)*(d-2));
 case 'model12':return r('Break-even models','Cost is '+a+'x + '+b*c+' and revenue is '+d+'x. Break-even quantity?',c,'Set revenue equal to cost and divide the fixed cost by revenue minus variable cost per unit.',c+1);
 case 'grow12':return r('Recover an initial value','After two increases of '+a*10+'% a fund has $'+b*(10+a)**2+'. Starting dollars?',100*b,'Divide by the square of the growth factor.',100*b+10);
 case 'decay12':return r('Decay thresholds','A sample starts at '+8*a+' units and halves every '+b+' hours. Hours until '+a+' units remain?',3*b,'Solve the ratio by powers of one half, then convert periods to hours.',8*b);
 case 'log12':return r('Log equations','Solve log base '+a+' of (x + '+b+') = '+c+'.',a**c-b,'Rewrite in exponential form, isolate x and check the domain.',a**c+b);
 case 'seq12':return r('Recursive models','Start at '+a+'. Each update doubles the value and adds '+b+'. Value after three updates?',8*a+7*b,'Track both the initial term and each added amount through three updates.',8*a+3*b);
 case 'series12':return r('Infinite series','First term '+a+', common ratio '+b+'/'+(b+1)+'. Sum to infinity?',a*(b+1),'The ratio is below one. Divide the first term by one minus the ratio.',a*b);
 default:throw Error(id)
 }}
function math(g,w){
const u=Math.floor(w/3),mode=w%3,id=strands[g][u],seed=17*g+11*w+3;
const get=k=>problem(id,seed+k,g),[name,q,v,,rule]=get(0);
const pack=([_,p,a,b,f])=>[p,a,b,f].join('~');
let focus=['Explore','Apply','Review'][mode],other=mode===2&&u?problem(strands[g][u-1],seed+5,g):get(2);
let show=get(3);
const stretch=['Point to each part.','Draw a matching picture.','Check with the opposite operation when possible.','Write a matching number sentence.','Explain why your method works.','Estimate first and compare your result.','Label quantities and justify each operation.','Describe a common mistake and correct it.','Check the result using a different representation.','State any restrictions on your solution.','Justify the formula and the units, if any.','Describe how changing one input affects the result.','State an assumption and test your result at a boundary.'][g];
return [name+' · '+focus,['Sketch or act out the quantities. ','Predict the answer before calculating. ','Tell someone which method you would use. '][mode]+q,q+' Answer: '+v+'. '+rule,pack(get(1)),show[1]+' '+['Draw or write your solution.','Show two steps and explain your choice.','Check your result another way.'][mode]+' Then check against '+show[2]+'. '+stretch,pack(other)]}
