'use strict';
// Each scene references one original zero-based line of its DHCB story.
// Fields: line, map, action, scene name, role-play prompt, pieces, optional labels.
const adventures = [
  {
    id:'vn-cay-khe', role:'Người em', cover:'starfruit', relic:'sack', prize:'Túi ba gang',
    ending:'Bạn đem vàng mua ruộng, dựng nhà và giúp những gia đình khó khăn trong làng.',
    words:'tree bird sea island'.split(' '),
    scenes:[
      [5,4,'find','Mùa khế ngọt','Cây khế bên túp lều trĩu quả. Hãy dành ba quả chín cho vị khách có cánh.','starfruit leaf bamboo','Khế'],
      [10,2,'talk','Lời hẹn của chim','“Ăn một quả, trả một cục vàng.” Chim thần dặn mang chiếc túi nào?','eagle','Túi mười hai gang|Túi ba gang',1,'Chim chỉ chở nổi một túi nhỏ vừa ba gang tay.'],
      [12,6,'race','Bay qua biển','Chim thần đã sải cánh. Theo các luồng gió đưa bạn tới đảo vàng.','feather'],
      [14,3,'carry','Vừa đủ thôi','Nhặt vàng cho vào túi rồi mang túi về chỗ chim thần.','coins sack eagle','Vàng|Túi nhỏ|Chim thần']
    ]
  },
  {
    id:'vn-coc-kien-troi',role:'Cóc',actor:'frog',cover:'frog',relic:'drum',prize:'Trống nhà trời',
    ending:'Tiếng trống nhỏ đã gọi được mưa. Đồng ruộng lại xanh, bạn bè cùng nhau trở về.',
    words:'forest crab sky water'.split(' '),
    scenes:[
      [7,2,'ally','Băng rừng gọi bạn','Trời hạn lâu ngày. Chọn một người bạn cùng lên thiên đình.','bear fox','Gấu giữ cửa|Cáo thám thính'],
      [11,6,'order','Bày binh','Theo lời Cóc, Gấu vào vị trí sau Cáo. Cua phải đến chum nước trước tiên.','crab fox bear','Cua|Cáo|Gấu'],
      [12,6,'beat','Đánh trống kêu oan','Ba hồi trống sẽ đưa lời thỉnh cầu tới Ngọc Hoàng.','drum','Gõ trống'],
      [26,4,'find','Mưa về làng','Mây kéo về rồi! Gom những giọt mưa đầu tiên tưới đồng.','drop leaf star','Giọt mưa']
    ]
  },
  {
    id:'vn-chu-cuoi',role:'Cuội',cover:'leaf',relic:'star',prize:'Sao Trung thu',
    ending:'Dưới gốc đa trên cung trăng, Cuội dõi theo những chiếc đèn sao của trẻ nhỏ dưới làng.',
    words:'leaf tree water moon'.split(' '),
    scenes:[
      [6,2,'pairs','Bí mật lá đa','Hổ mẹ vừa tìm được lá thuốc. Ghép những dấu vết giống nhau để học bí quyết.','leaf drop feather'],
      [11,4,'talk','Lời ông lão','“Con nhớ đấy, gốc cây đa chỉ được tưới bằng thứ gì?”','sage','Nước sạch|Nước bẩn',0,'Nước bẩn chạm rễ sẽ khiến cây bật khỏi mặt đất.'],
      [12,0,'carry','Thầy thuốc nhỏ','Đem lá thuốc đến cứu người. Đưa lá qua nước sạch trước khi gặp ông lão.','leaf drop sage','Lá đa|Nước sạch|Ông lão'],
      [25,5,'race','Theo rễ đa','Cây bất ngờ bay lên! Bám theo vệt sáng giữa các vì sao để tới cung trăng.','star']
    ]
  },
  {
    id:'vn-su-tich-dua-hau',role:'Mai An Tiêm',cover:'watermelon',relic:'watermelon',prize:'Dưa đỏ đảo xa',
    ending:'Những quả dưa khắc tên đã vượt biển. Gia đình An Tiêm được đón về đất liền.',
    words:'island seed watermelon boat'.split(' '),
    scenes:[
      [13,3,'listen','Dựng nhà trên đảo','Bạn bắt đầu bằng hai bàn tay trắng. Nghe tiếng Anh để tìm những gì có trên đảo.','water fish bird'],
      [16,3,'find','Quà từ chim lạ','Một chú chim vừa đánh rơi những hạt giống xuống bãi cát.','seed rock shell','Hạt giống'],
      [19,0,'order','Dây xanh trên cát','Trồng dưa từ hạt. Tưới nước trước khi lá xòe, quả ngọt đến sau cùng.','seed drop leaf watermelon','Gieo hạt|Tưới|Lá xanh|Quả chín'],
      [22,3,'carry','Lá thư trên sóng','Khắc tên lên vỏ dưa để nhắn tin cho thuyền chài.','watermelon scroll boat','Dưa hấu|Khắc tên|Thuyền']
    ]
  },
  {
    id:'vn-cay-tre-tram-dot',role:'Anh Khoai',cover:'bamboo',relic:'bamboo',prize:'Đốt tre thần',
    ending:'Lời hứa được giữ. Bạn đọc “khắc xuất” để thả mọi người ra, sân làng lại rộn tiếng cười.',
    words:'bird forest tree leaf'.split(' '),
    scenes:[
      [10,4,'ally','Lời hứa ba năm','Phải tìm cây tre trăm đốt trước đám cưới. Bạn nhờ ai dẫn đường?','bird rabbit','Chim dò lối|Thỏ dẫn đường'],
      [18,2,'find','Lời Bụt dặn','Không cây nào đủ dài. Gom ba bó tre có tổng cộng trăm đốt.','bamboo leaf feather','Bó tre'],
      [19,2,'beat','Khắc nhập','Đọc thần chú theo nhịp để nối các đốt tre thành một cây.','bamboo','Khắc nhập'],
      [22,4,'talk','Qua cổng hẹp','Tre đã liền thành một cây quá dài. Muốn tách ra để vác qua cổng, bạn sẽ đọc gì?','sage','Khắc xuất|Khắc nhập',0,'“Nhập” nối các đốt, “xuất” tách chúng ra.']
    ]
  },
  {
    id:'vn-banh-chung-banh-giay',role:'Lang Liêu',cover:'cakeleaf',relic:'cakeleaf',prize:'Bánh chưng xanh',
    ending:'Vua Hùng nhận ra hương vị quê nhà trong hạt gạo. Từ ấy, hai thứ bánh luôn có mặt ngày Tết.',
    words:'rice bean leaf cake'.split(' '),
    scenes:[
      [11,5,'talk','Giấc mơ đêm Tết','“Thứ gì quý vì nuôi sống con người mỗi ngày?” Vị thần nhìn ra đồng lúa.','sage','Châu báu|Hạt gạo',1,'Thứ quý nhất lớn lên trên những thửa ruộng.'],
      [12,1,'listen','Lựa nguyên liệu','Nghe tên từng nguyên liệu rồi mang về gian bếp của Lang Liêu.','rice bean leaf'],
      [13,0,'order','Gói bánh vuông','Trải lá, cho gạo nếp rồi thêm đậu. Gói chiếc bánh tượng trưng cho đất.','leaf rice bean cakeleaf','Trải lá|Nếp|Đậu|Gói bánh'],
      [18,4,'carry','Dâng lễ','Mang bánh chưng qua chỗ giã bánh giầy, rồi dâng cả hai thứ bánh lên vua cha.','cakeleaf drum king','Bánh chưng|Giã bánh|Vua Hùng']
    ]
  },
  {
    id:'vn-su-tich-ho-guom',role:'Sứ giả Lam Sơn',cover:'sword',relic:'sword',prize:'Dấu ấn Thuận Thiên',
    ending:'Rùa Vàng mang gươm về cho Long Quân. Mặt hồ lại êm, từ đó có tên là hồ Hoàn Kiếm.',
    words:'fish star tree turtle'.split(' '),
    scenes:[
      [8,3,'beat','Ba lần thả lưới','Lưới của Lê Thận bỗng nặng trĩu. Kéo lưới theo nhịp sóng.','fishing','Kéo lưới'],
      [13,5,'pairs','Chữ sáng trong đêm','Ánh thép soi vách lều. Ghép từng đôi dấu hiệu để đọc dòng chữ trên gươm.','sword scroll star'],
      [17,2,'carry','Hai mảnh ghép','Đưa lưỡi gươm tới gốc đa để lắp chuôi, rồi trao cho chủ tướng.','sword leaf king','Lưỡi gươm|Gốc đa|Lê Lợi'],
      [27,7,'talk','Ngày trả gươm','Rùa Vàng nhô đầu lên. “Giặc đã lui, Long Quân xin nhận lại gươm.”','turtle','Xin gửi lại gươm|Ta sẽ cất đi',0,'Thanh gươm là vật mượn để bảo vệ dân lành.']
    ]
  },
  {
    id:'vn-son-tinh-thuy-tinh',role:'Sơn Tinh',cover:'king',relic:'drop',prize:'Giọt nước đầu nguồn',
    ending:'Nước rút dần. Từ trên cao, bạn nhìn thấy những mái nhà và ruộng lúa an toàn.',
    words:'horse chicken bird mountain'.split(' '),
    scenes:[
      [9,4,'listen','Sính lễ nhà vua','Nghe tên các con vật để tìm đủ lễ vật trước khi mặt trời mọc.','elephant chicken horse'],
      [11,1,'race','Trước khi gà gáy','Vượt đồng cỏ theo cờ chỉ đường, kịp mang lễ đến kinh thành.','scroll'],
      [18,4,'ally','Cơn lũ tới','Nước dâng tràn làng. Chọn người giúp bạn đưa dân lên núi.','horse bird','Ngựa chở người|Chim tìm lối'],
      [21,6,'beat','Nâng núi','Mỗi đợt sóng lên, hãy nâng núi cao thêm hai gang tay.','rock','Nâng núi']
    ]
  },
  {
    id:'fb-tortoise-hare',role:'Rùa',actor:'turtle',cover:'turtle',relic:'feather',prize:'Lông vũ bền bỉ',
    ending:'Khi Thỏ vừa bừng tỉnh, Rùa đã tới đích. Chậm mà chắc cũng có thể thắng cuộc!',
    words:'rabbit grass tree turtle'.split(' '),
    scenes:[
      [1,1,'listen','Lời thách đấu','Cáo làm trọng tài. Nghe tên các bạn tham gia cuộc đua.','fox rabbit turtle'],
      [2,2,'pairs','Chuẩn bị đường đua','Cáo giấu những cặp biển báo dọc đường. Hãy tìm đủ ba cặp.','star leaf feather'],
      [3,1,'talk','Bóng cây mát','“Rùa ơi, nghỉ một lát nhé?” Thỏ mời bạn nằm dưới gốc cây.','rabbit','Ngủ một giấc|Cứ bước đều',1,'Rùa muốn về đích bằng những bước chân đều đặn.'],
      [5,1,'race','Vạch đích','Thỏ đã ngủ quên. Đi qua đủ các mốc trên đường đua của Cáo.','star']
    ]
  },
  {
    id:'fb-woodpecker-turtle-deer',role:'Chim gõ kiến',actor:'bird',cover:'deer',relic:'leaf',prize:'Lá tình bạn',
    ending:'Ba người bạn đều thoát nạn. Nhờ biết chia việc, không ai phải ở lại một mình.',
    words:'deer feather bird turtle'.split(' '),
    scenes:[
      [6,2,'listen','Tiếng kêu bên hồ','Hươu mắc bẫy! Nghe và tìm đúng ba người bạn trong rừng.','deer bird turtle'],
      [12,0,'beat','Đánh lạc hướng','Bay đến cửa nhà thợ săn. Gõ cánh thật đều để giữ chân ông ấy.','feather','Vỗ cánh'],
      [27,2,'order','Gỡ dây','Rùa gặm dây, Hươu giật chân, Chim báo an toàn.','turtle deer bird','Rùa|Hươu|Chim'],
      [39,2,'carry','Cứu Rùa','Dẫn Hươu tới chiếc bao, dùng sừng nâng bao rồi đưa Rùa về hồ.','deer sack drop','Hươu|Chiếc bao|Bờ hồ']
    ]
  },
  {
    id:'fb-timid-rabbit',role:'Thỏ con',actor:'rabbit',cover:'rabbit',relic:'scroll',prize:'Bản đồ sự thật',
    ending:'Chỉ là quả dừa rơi trên lá! Bạn quay lại báo tin để cả khu rừng yên tâm.',
    words:'leaf bear coconut tree'.split(' '),
    scenes:[
      [4,2,'race','Tiếng động lạ','Rầm! Thỏ con tưởng mặt đất đang vỡ. Lần theo dấu chân ra bìa rừng.','leaf'],
      [15,1,'ally','Cả đàn chạy theo','Mọi người đều hoảng sợ. Nhờ một người bạn cùng về kiểm tra.','deer bear','Hươu dò đường|Gấu che chở'],
      [35,2,'pairs','Dưới gốc cọ','Tìm những cặp dấu vết để biết tiếng động phát ra từ đâu.','leaf coconut tree'],
      [36,2,'talk','Sự thật dưới tán lá','Bạn thấy một trái dừa nằm trên lá cọ. Bạn sẽ báo tin gì?','deer','Dừa rơi thôi!|Đất đang nứt!',0,'Hãy tin vào dấu vết bạn vừa tìm được.']
    ]
  },
  {
    id:'fb-frog-in-well',role:'Ếch nhỏ',actor:'frog',cover:'drop',relic:'fish',prize:'Cá nhỏ hiếu kỳ',
    ending:'Trong phiên bản này, bạn đã biết nhìn cả bầu trời lẫn con đường dưới chân.',
    words:'frog sky water cow'.split(' '),
    scenes:[
      [1,7,'pairs','Dưới đáy giếng','Nước tối và mát. Tìm ba cặp bạn nhỏ dưới đáy giếng.','crab fish frog'],
      [4,5,'listen','Khoảng trời bé xíu','Lắng nghe ba từ tiếng Anh chỉ những điều Ếch nhìn thấy khi đêm xuống.','moon star sky'],
      [8,7,'find','Nước dâng','Mưa lớn làm giếng đầy. Bắt ba bọt nước để nổi lên miệng giếng.','drop fish crab','Bọt nước'],
      [11,1,'talk','Bước ra thế giới','Ngoài giếng có tiếng chân đang đến gần. Bạn chọn cách nào để Ếch an toàn?','cow','Chỉ ngước lên trời|Dừng lại, nhìn đường',1,'Nhìn cả trên trời lẫn dưới đất khi bước ra đường.']
    ]
  },
  {
    id:'ft-jack-beanstalk',role:'Jack',cover:'bean',relic:'bean',prize:'Hạt đậu thần',
    ending:'Bạn mang được quả trứng vàng về nhà. Từ nay, hai mẹ con có thể tự lo cuộc sống.',
    words:'cow seed sky egg'.split(' '),
    scenes:[
      [15,1,'carry','Bí mật ở chợ','Dắt bò đến gặp ông lão và nhận những hạt đậu thần.','cow sage bean','Bò sữa|Ông lão|Hạt đậu'],
      [33,0,'order','Một đêm kỳ diệu','Hạt bén rễ, nảy mầm, xòe lá rồi vươn tới các vì sao.','bean seed leaf star','Hạt đậu|Nảy mầm|Lá|Vì sao'],
      [36,6,'race','Bên trên mây','Men theo lá đậu khổng lồ để đến lâu đài của người khổng lồ.','leaf'],
      [69,6,'listen','Tiếng gọi mái nhà','Nghe và tìm gà mái, trứng vàng cùng chiếc lông rơi trên lối về.','chicken egg feather']
    ]
  },
  {
    id:'ft-three-little-pigs',role:'Lợn út',actor:'pig',cover:'pig',relic:'house',prize:'Ngôi nhà gạch',
    ending:'Ngôi nhà vững vàng qua cơn gió. Bạn đã dùng trí thông minh để trở về an toàn.',
    words:'pig rock wolf apple'.split(' '),
    scenes:[
      [3,1,'pairs','Vật liệu làm nhà','Anh em Lợn con tìm vật liệu. Ghép những bó rơm, cành cây và viên gạch cùng loại.','rice bamboo brick'],
      [21,4,'beat','Xây nhà gạch','Canh từng hàng gạch thẳng để dựng ngôi nhà chắc chắn.','house','Đặt gạch'],
      [24,0,'talk','Tiếng gõ cửa','“Lợn con ơi, cho ta vào!” Bạn nhận ra tiếng Sói ngoài cửa.','wolf','Mở cửa ngay|Giữ cửa đóng',1,'Sói đang chờ bên ngoài. Ngôi nhà gạch rất vững.'],
      [45,0,'find','Mẹo vườn táo','Hái táo chín để đánh lạc hướng Sói rồi chạy về nhà.','apple leaf bean','Táo']
    ]
  },
  {
    id:'ft-ugly-duckling',role:'Vịt con',actor:'duck',cover:'swan',relic:'swan',prize:'Thiên nga trắng',
    ending:'Mặt hồ in bóng một thiên nga tuyệt đẹp. Cuối cùng bạn cũng tìm thấy đàn của mình.',
    words:'egg duck feather bird'.split(' '),
    scenes:[
      [21,1,'beat','Quả trứng cuối cùng','Vịt mẹ vẫn kiên nhẫn chờ. Gõ nhẹ từ bên trong để vỏ trứng nứt ra.','egg','Gõ vỏ'],
      [30,3,'listen','Lần đầu xuống nước','Theo tiếng gọi của mẹ, làm quen với thế giới bên ngoài vỏ trứng.','duck water fish'],
      [117,5,'race','Đàn chim phương xa','Những đôi cánh trắng bay qua đêm lạnh. Theo vệt lông vũ tới mùa xuân.','feather'],
      [153,2,'order','Soi bóng','Nhớ lại lúc còn trong trứng, khi là vịt con rồi soi bóng thiên nga.','egg duck swan','Quả trứng|Vịt con|Thiên nga']
    ]
  },
  {
    id:'my-midas',role:'Vua Midas',cover:'coins',relic:'coins',prize:'Đồng vàng Pactolus',
    ending:'Phép thuật tan theo dòng nước. Chưa bao giờ một miếng bánh bình thường lại ngon đến vậy!',
    words:'bread apple food river'.split(' '),
    scenes:[
      [3,4,'carry','Vị khách lạc đường','Mời ông lão dùng bữa, sau đó đưa ông trở về bên vị thần.','sage bread star','Ông lão|Bữa ăn|Vị thần'],
      [10,0,'find','Bàn tay vàng','Những vật bạn chạm vào đều hóa vàng. Nhặt đủ ba món lấp lánh.','coins apple leaf','Vàng'],
      [12,4,'talk','Bữa trưa kỳ lạ','Ngay cả bánh mì cũng biến thành vàng. Bạn muốn xin thần điều gì?','sage','Xin hóa giải|Xin thêm vàng',0,'Vàng không thể thay cho thức ăn.'],
      [19,7,'race','Suối nguồn','Lần theo dòng nước mát để gột sạch phép thuật khỏi hai bàn tay.','drop']
    ]
  }
];
