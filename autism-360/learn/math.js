// Each skill receives a model, two independent checks and a transfer task.
const strands=[
'count next compare join take shapes count more join take ten pattern',
'next compare join take tens ones missing more ten halves clock length',
'tens ones hundreds compare add subtract missing even coin clock array perimeter',
'array share table equal halves fraction perimeter area clock length mass missing',
'hundreds round table divide factor equal fracadd decimal area perimeter angle symmetry',
'decimal fracadd fracmul divide round product volume metric coord average area percent',
'ratio rate percent negative abs fraction coord average range area volume simple',
'negative signed rate percent discount simple distribute triangle circle chance average scale',
'power root scientific slope line simple system right volume function average chance',
'simple distribute slope line intercept system power product quad function seq average',
'angle triangle right scale area circle cyl distance midpoint trig chance combo',
'quad vertex root power growth decay log function seq series combo conditional',
'rate growth decay log comp inverse seq series expected change derivative integral'
].map(x=>x.split(' '));
const round=n=>Math.round(n*1000)/1000;
function problem(id,n,g){
 const a=2+n%7,b=2+Math.floor(n/3)%6,c=1+n%4,d=a+b,x=10*a+b,y=10*b+c,m=1+n%5;
 const r=(name,q,v,rule,alt=Number(v)+1)=>[name,q,String(v),String(alt),rule];
 switch(id){
 case 'count':return r('Count a set','Count the marks. '+('● '.repeat(a)).trim(),a,'Touch each mark once. The last number tells how many.');
 case 'next':return r('One more','Which number comes after '+(g?x:a)+'?',(g?x:a)+1,'Take one step forward on a number line.',g?x:a);
 case 'compare':return r('Compare numbers','Which is greater?',g?x+c:a+c,'The larger number is farther right on a number line.',g?x:a);
 case 'join':return r('Put groups together',m+(m===1?' bird lands. ':' birds land. ')+c+(c===1?' more arrives. How many now?':' more arrive. How many now?'),m+c,'Start at '+m+' and count on '+c+' more.');
 case 'take':return r('Take away',a+' beads are here. Remove '+Math.min(a,m)+'. How many stay?',a-Math.min(a,m),'Cross off one bead for each bead removed.');
 case 'shapes':return r('Name shapes','Which shape has '+(n%2?3:4)+' straight sides?',n%2?'Triangle':'Square','A triangle has three sides. A square has four.',n%2?'Square':'Triangle');
 case 'more':return r('Compare groups','How many more is '+(a+c)+' than '+a+'?',c,'Match equal pairs, then count the leftovers.',a+c);
 case 'ten':return r('Make ten',(g?'A box holds 10. You put in '+a+'. How many more fit?':a+' plus what makes 10?'),10-a,'Fill a row of ten boxes. Count the empty ones.');
 case 'pattern':return r('Repeating patterns',n%2?'Next shape? ● ▲ ● ▲ ● …':'Next shape? ▲ ● ▲ ● ▲ …',n%2?'▲':'●','Repeat the two shapes in the same order.',n%2?'●':'▲');
 case 'tens':return r('Groups of ten','How many full tens are in '+x+'?',a,'The digit one place left of the ones counts tens.',b===a?0:b);
 case 'ones':return r('Ones place','How many ones remain after grouping '+x+' into tens?',b,'Read the last digit.');
 case 'hundreds':return r('Hundreds place','Value of the first digit in '+(100*a+y)+'?',100*a,'Each hundred equals ten tens.',10*a);
 case 'missing':return r('Missing addend','What goes in the box? '+a+' + □ = '+d,b,'Subtract the known part from the total.');
 case 'halves':return r('Equal halves','Share '+(2*a)+' items equally between two people. How many each?',a,'Pair the items. Give one from each pair to each person.');
 case 'clock':return r('Read time','It is '+a+':00. What time is it '+(n%2?30:60)+' minutes later?',n%2?a+':30':(a+1)+':00','Thirty minutes is half an hour. Sixty is one hour.',n%2?(a+1)+':00':a+':30');
 case 'length':return r('Measure length','A line starts at '+b+' cm and ends at '+d+' cm. How long in cm?',a,'Subtract the starting mark from the ending mark.',d);
 case 'add':return r('Add two-digit numbers',x+' + '+y+' = ?',x+y,'Add ones, regroup tens, then add the tens.',x+y-10);
 case 'subtract':return r('Two-digit differences',x+' − '+(a+2)+' = ?',x-a-2,'Subtract in parts. Check by adding back the second number.',x-a+8);
 case 'even':return r('Odd or even','Can '+x+' objects be paired with none left?',x%2?'No':'Yes','Even numbers end in 0, 2, 4, 6 or 8.',x%2?'Yes':'No');
 case 'coin':return r('Counting coins',a+' dimes and '+b+' nickels. Total cents?',10*a+5*b,'Each dime adds ten cents and each nickel adds five.',10*a+b);
 case 'array':return r('Rows and columns',a+' equal rows of '+b+'. How many items?',a*b,'Add '+b+' once for each of the '+a+' rows.',a*b+b);
 case 'perimeter':return r('Perimeter','Distance around a '+a+' by '+b+' rectangle in units?',2*d,'Add two lengths and two widths.',d);
 case 'share':return r('Equal groups','Share '+a*b+' cards equally among '+a+' players. Cards per player?',b,'Divide the total by the number of players.');
 case 'table':return r('Multiplication facts',a+' × '+(b+2)+' = ?',a*(b+2),'Use '+a+' × '+b+' and add two more groups of '+a+'.',a*(b+1));
 case 'equal':return r('Equivalent fractions',m+'/'+(m+2)+' = □/'+(2*m+4)+'. Find □.',2*m,'Double both numbers to keep the same value.');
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
 case 'average':return r('Arithmetic mean','Mean of '+[x-b,x,x+b].join(', ')+'?',x,'Add the three values and divide by three. The endpoints balance.',x+b);
 case 'percent':return r('Find a percent',a*10+'% of '+b*10+'?',a*b,'Write the percentage as a decimal, then multiply.',10*a*b);
 case 'ratio':return r('Part-to-part ratio','Red to blue is '+a+' to '+b+'. With '+a*3+' red, how many blue?',3*b,'Both parts of the ratio scale by three.');
 case 'rate':return r('Unit price',a+' items cost $'+x*a+'. Dollars per item?',x,'Divide total cost by item count.',x+a);
 case 'negative':return r('Integers','Start at −'+a+' and add '+b+'. Result?',b-a,'Move right from the negative starting value.',-d);
 case 'abs':return r('Absolute value','Distance from −'+x+' to zero?',x,'Distance is nonnegative.',-x);
 case 'range':return r('Range','Range of '+[b,d,d+c].join(', ')+'?',a+c,'Subtract the smallest value from the largest.',d+c);
 case 'simple':return r('Solve for x',a+'x + '+b+' = '+(a*c+b)+'. Find x.',c,'Subtract '+b+' from both sides, then divide by '+a+'.');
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
 case 'intercept':return r('Intercepts','Find the y-intercept value for y = '+a+'x − '+b+'.',-b,'Set x equal to zero.',b);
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
 default:throw Error(id)
 }}
function math(g,w){
const u=Math.floor(w/3),mode=w%3,id=strands[g][u],seed=17*g+11*w+3;
const get=k=>problem(id,seed+k,g),[name,q,v,,rule]=get(0);
const pack=([_,p,a,b,f])=>[p,a,b,f].join('~');
let focus=['Explore','Apply','Review'][mode],other=mode===2&&u?problem(strands[g][u-1],seed+5,g):get(2);
let show=get(3);
return [name+' · '+focus,['Sketch or act out the quantities. ','Predict the answer before calculating. ','Tell someone which method you would use. '][mode]+q,q+' Answer: '+v+'. '+rule,pack(get(1)),show[1]+' '+['Draw or write your solution.','Show two steps and explain your choice.','Check your result another way.'][mode]+' Then check against '+show[2]+'.',pack(other)]}
