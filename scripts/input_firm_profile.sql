-- Auto-generated from Google Sheet export (firm_profile)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.firm_profile (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_name text NOT NULL,
    partner_phone text,
    partner_email text,
    address text,
    gstin text,
    firm_pan text,
    bank_name text,
    bank_account text,
    bank_ifsc text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

INSERT INTO public.firm_profile
(firm_name, partner_phone, partner_email, address, gstin, firm_pan, bank_name, bank_account, bank_ifsc)
VALUES
('CA Practice','9876543210','partner@gmail.com','123, Main Street, Vadodara','123455','ABC13242','ICICI BANK','1234567890','HDFC121324'),

('Shah & Co, Chartered Accountants','9820123365','info@shahca.com','45, Nariman Point, Mittal Court, Mumbai - 400021','27AABCS5678R2Z9','ABCPS5678R','ICICI Bank','23456789012345','ICIC0002345'),

('Agarwal & Agarwal','9811122243','admin@agarwalca.com','101, Connaught Place, New Delhi - 110001','07AAECA8901P3Q1','AAECA8901P','State Bank of India','34567890123456','SBIN0003456'),

('Mehta & Sons, CAs','9998877574','partner@mehtaca.com','78, CG Road, Ellisbridge, Ahmedabad - 380006','24AADCM2345Q6Z8','AADCM2345Q','Axis Bank','45678901234567','UTIB0004567'),

('Patel & Patel Associates','9925012254','hello@patelca.com','12, Ashram Road, Navrangpura, Ahmedabad - 380009','24AADCP6789R1Z3','AADCP6789R','Bank of Baroda','56789012345678','BARB0005678'),

('Desai Chartered Accountants','9824011132','office@desaica.com','56, Fatehgunj, Vadodara - 390002','24AAECD9012P4Q5','AAECD9012P','Kotak Mahindra Bank','67890123456789','KKBK0006789'),

('Iyer & Iyer','9845012254','contact@iyerca.com','23, MG Road, Ernakulam, Kochi - 682011','32AAECI3456Q7Z8','AAECI3456Q','Federal Bank','78901234567890','FDRL0007890'),

('Nair & Associates','9846123365','mail@nairca.com','89, Palayam, Thiruvananthapuram - 695001','32AADCN7890R1Z2','AADCN7890R','South Indian Bank','89012345678901','SIBL0008901'),

('Sen & Dasgupta','9830012254','info@sendgca.com','34, Park Street, Kolkata - 700016','19AAECS2345P6Q7','AAECS2345P','Punjab National Bank','90123456789012','PUNB0009012'),

('Banerjee & Mukherjee','9831123365','admin@banerjeeca.com','67, Salt Lake, Sector V, Kolkata - 700091','19AADCB5678R8Z9','AADCB5678R','Canara Bank','1234567890123','CNRB0000123'),

('Joshi & Kulkarni','9822012254','contact@joshica.com','90, FC Road, Deccan, Pune - 411004','27AADCJ8901P1Z2','AADCJ8901P','Bank of Maharashtra','12345098765432','MAHB0001234'),

('Patil & Patil, CAs','9890012254','office@patilca.com','11, Tilak Road, Sadashiv Peth, Pune - 411030','27AADCP3456Q3Z4','AADCP3456Q','Union Bank of India','23456109876543','UBIN0005678'),

('Joshi & Associates','9879012254','hello@joshiaso.com','55, MG Road, Indore - 452001','23AADCJ6789R4Q5','AADCJ6789R','IDBI Bank','34567210987654','IBKL0003456'),

('Sharma & Sharma','9878012254','admin@sharmaca.com','78, MI Road, Jaipur - 302001','08AAECS9012P5Q6','AAECS9012P','State Bank of India','45678321098765','SBIN0004567'),

('Rathore & Associates','9829012254','info@rathoreca.com','23, Sardar Patel Marg, Jodhpur - 342001','08AADCR2345Q6Z7','AADCR2345Q','RBL Bank','56789432109876','RATN0005678'),

('Reddy & Reddy','9848012254','partner@reddyca.com','45, Banjara Hills, Hyderabad - 500034','36AADCR5678R7Z8','AADCR5678R','HDFC Bank','67890543210987','HDFC0006789'),

('Rao & Rao Associates','9849123365','office@raoca.com','67, Jubilee Hills, Hyderabad - 500033','36AADCR8901P8Q9','AADCR8901P','ICICI Bank','78901654321098','ICIC0007890'),

('Menon & Menon','9895012254','info@menonca.com','89, MG Road, Bangalore - 560001','29AAECM1234Q9Z0','AAECM1234Q','Axis Bank','89012765432109','UTIB0008901'),

('Shetty & Shetty','9880012254','admin@shettca.com','12, Koramangala, Bangalore - 560034','29AADCS4567R0Z1','AADCS4567R','Kotak Mahindra Bank','90123876543210','KKBK0009012'),

('Hegde & Associates','9900012254','mail@hegdeca.com','34, Malleswaram, Bangalore - 560003','29AADCH7890P1Q2','AADCH7890P','Federal Bank','1234987654321','FDRL0000123'),

('Nair & Pillai','9947012254','contact@nairpca.com','56, Marine Drive, Kochi - 682031','32AADCN1234Q2Z3','AADCN1234Q','Canara Bank','12345098761234','CNRB0001234'),

('Singh & Singh','9810012254','office@singhca.com','78, Sector 17, Chandigarh - 160017','04AAECS4567P3Q4','AAECS4567P','Punjab National Bank','23456109872345','PUNB0002345'),

('Khanna & Khanna','9811122909','info@khannaca.com','90, Mall Road, Ludhiana - 141001','03AADCK7890R4Q5','AADCK7890R','State Bank of India','34567210983456','SBIN0003456'),

('Ghosh & Associates','9832012254','admin@ghoshca.com','12, Gariahat, Kolkata - 700029','19AADCG1234Q5Z6','AADCG1234Q','United Bank of India','45678321094567','UTBI0004567'),

('Dutta & Roy','9833123365','partner@duttaca.com','34, Salt Lake, Sector 1, Kolkata - 700064','19AADCD5678R6Z7','AADCD5678R','Allahabad Bank','56789432105678','ALLA0005678'),

('Thomas & Kuruvilla','9847012254','info@thomasca.com','11, MG Road, Trivandrum - 695001','32AADCT8901P7Q8','AADCT8901P','Dhanlaxmi Bank','67890543216789','DLXB0006789'),

('Zachariah & Sons','9848123365','mail@zachca.com','22, Kottayam, Kerala - 686001','32AADCZ1234Q8Z9','AADCZ1234Q','CSB Bank','78901654327890','CSBK0007890'),

('Pandey & Pandey','9935012254','office@pandeyca.com','33, Hazratganj, Lucknow - 226001','09AADCP4567R9Z0','AADCP4567R','Bank of Baroda','89012765438901','BARB0008901'),

('Tiwari & Associates','9936123365','contact@tiwarica.com','44, Civil Lines, Kanpur - 208001','09AADCT7890P0Q1','AADCT7890P','IDBI Bank','90123876549012','IBKL0009012'),

('Verma & Verma','9892012254','admin@vermaca.com','55, Hazratganj, Lucknow - 226001','09AADCV1234Q1Z2','AADCV1234Q','HDFC Bank','1234987650123','HDFC0000123'),

('Kishore & Associates','9848011910','info@kishoreca.com','101, Ameerpet, Hyderabad - 500016','36AADCK4567R2Z3','AADCK4567R','ICICI Bank','12345098762345','ICIC0001234'),

('Raghavan & Raghavan','9845123365','mail@raghavca.com','202, T Nagar, Chennai - 600017','33AADCR7890P3Q4','AADCR7890P','Indian Bank','23456109873456','IDIB0002345'),

('Krishnan & Co','9884012254','partner@krishnca.com','303, Anna Salai, Chennai - 600002','33AADCK1234Q4Z5','AADCK1234Q','City Union Bank','34567210984567','CIUB0003456'),

('Swaminathan & Associates','9885123365','office@swamica.com','404, Mylapore, Chennai - 600004','33AADCS4567R5Z6','AADCS4567R','Karur Vysya Bank','45678321095678','KVBL0004567'),

('Bhatt & Shah','9825123365','info@bhattca.com','505, C G Road, Ahmedabad - 380009','24AADCB7890P6Q7','AADCB7890P','Yes Bank','56789432106789','YESB0005678'),

('Mistry & Mistry','9826234476','admin@mistryca.com','606, Race Course, Vadodara - 390007','24AADCM1234Q7Z8','AADCM1234Q','IDFC First Bank','67890543217890','IDFB0006789'),

('Saboo & Associates','9879011910','mail@sabooca.com','12, Sitabuldi, Nagpur - 440012','27AADCS4567R8Z9','AADCS4567R','Bank of Maharashtra','78901654328901','MAHB0007890'),

('Kulkarni & Co','9890123365','office@kulkca.com','34, JM Road, Pune - 411005','27AADCK7890P9Q0','AADCK7890P','HDFC Bank','89012765439012','HDFC0008901'),

('Choudhury & Co','9861012254','contact@choudca.com','15, GS Road, Guwahati - 781005','18AADCC1234Q0Z1','AADCC1234Q','State Bank of India','90123876540123','SBIN0009012'),

('Saikia & Associates','9862123365','info@saikiaca.com','25, Panbazar, Guwahati - 781001','18AADCS4567R1Z2','AADCS4567R','Axis Bank','1234987651234','UTIB0000123'),

('Mohanty & Mohanty','9937012254','admin@mohantca.com','35, Cuttack Road, Bhubaneswar - 751006','21AADCM7890P2Q3','AADCM7890P','Punjab National Bank','12345098763456','PUNB0001234'),

('Das & Associates','9938123365','office@dasassoca.com','45, Puri Road, Bhubaneswar - 751001','21AADCD1234Q3Z4','AADCD1234Q','UCO Bank','23456109874567','UCBA0002345'),

('Sinha & Sinha','9831012254','mail@sinhaca.com','55, Fraser Road, Patna - 800001','10AADCS4567R4Z5','AADCS4567R','Allahabad Bank','34567210985678','ALLA0003456'),

('Jalan & Jalan','9832134476','partner@jalanca.com','65, Exhibition Road, Patna - 800001','10AADCJ7890P5Q6','AADCJ7890P','Central Bank of India','45678321096789','CBIN0004567'),

('Bajaj & Bajaj','9893123365','info@bajajca.com','75, G E Road, Raipur - 492001','22AADCB1234Q6Z7','AADCB1234Q','Indian Overseas Bank','56789432107890','IOBA0005678'),

('Shukla & Associates','9894234476','admin@shuklaca.com','85, VIP Road, Raipur - 492001','22AADCS4567R7Z8','AADCS4567R','Bank of India','67890543218901','BKID0006789'),

('Lal & Lal','9895512254','office@lallalca.com','95, Boring Road, Patna - 800001','10AADCL7890P8Q9','AADCL7890P','HDFC Bank','78901654329012','HDFC0007890'),

('Singhal & Singhal','9896678810','contact@singhalca.com','105, Kavi Nagar, Ghaziabad - 201002','09AADCS1234Q9Z0','AADCS1234Q','ICICI Bank','89012765430123','ICIC0008901'),

('Goel & Goel','9897788921','mail@goelca.com','115, Raj Nagar, Ghaziabad - 201001','09AADCG4567R0Z1','AADCG4567R','Kotak Mahindra Bank','90123876541234','KKBK0009012'),

('Thakkar & Thakkar','9920112142','partner@thakkrca.com','125, SG Highway, Ahmedabad - 380054','24AADCT7890P1Q2','AADCT7890P','Yes Bank','1234987652345','YESB0000123');